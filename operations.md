---
layout: default
title: Operations
---

# Operations — Alwaysdata deployment, logs, monitoring

**Status:** reflects the verified live deployment as of 2026-12-06.
**Audience:** humans and LLM agents operating the hosted gateway.

## Topology

- **Host:** Alwaysdata shared hosting, SSH user `rawouter`
  (`ssh -i ~/.ssh/id_ed25519_cerchub rawouter@ssh-rawouter.alwaysdata.net`)
- **Public URL:** `https://rawouter.alwaysdata.net` (Alwaysdata reverse-proxy
  → program's private `[fd00::…]:8100`)
- **Deploy branch:** `router` (CI + production source of truth)
- **Program runs in its own PID + network namespace.** You cannot see or
  restart it from an SSH session; the panel is the only restart lever.
  Files under `/home/rawouter/…` *are* shared and editable from SSH.

## Host layout

| Path | Contents |
|---|---|
| `/home/rawouter/apps/rawouter/rawouter-gateway` | Live Linux binary |
| `/home/rawouter/apps/rawouter/rawouter-gateway.prev` | Previous binary (rollback) |
| `/home/rawouter/apps/rawouter/run.sh` | Launch wrapper: sets `RAWOUTER_GATEWAY_LISTEN_ADDR` (IPv6 bracketed), `RAWOUTER_ADMIN_LISTEN_ADDR=127.0.0.1:18081`, `RUST_LOG=info`, `exec ./rawouter-gateway` |
| `/home/rawouter/apps/rawouter/env.sh` | Secrets (mode `600`): provider keys, `RAWOUTER_POSTGRES_URL` (Neon), `RAWOUTER_REDIS_URL` (Upstash), admin key. Never print or commit. |
| `/home/rawouter/apps/rawouter/config/supply-nodes.toml` | 101-node pool — must match the repo copy (compare `sha256sum`) |
| `/home/rawouter/admin/logs/sites/<year>/sites-<YYYY-MM-DD>.log` | Captured program stdout/stderr, daily |

## Deploy procedure (binary swap)

```bash
# 1. Build from the deploy branch (GitHub Actions):
gh workflow run build-linux-gateway.yml --ref router
gh run watch                                  # artifact: rawouter-gateway

# 2. Verify + upload:
sha256sum rawouter-gateway                    # record local hash
scp rawouter-gateway rawouter@ssh-…:/home/rawouter/apps/rawouter/rawouter-gateway.new

# 3. Sanity-check config drift (must print identical hashes):
sha256sum /home/rawouter/apps/rawouter/config/supply-nodes.toml
sha256sum <repo>/config/supply-nodes.toml

# 4. Swap with rollback point, then restart in the panel:
#    Alwaysdata panel → Sites & domains → rawouter → Restart
cd /home/rawouter/apps/rawouter
cp -p rawouter-gateway rawouter-gateway.prev
mv -f rawouter-gateway.new rawouter-gateway && chmod +x rawouter-gateway
```

> The restart step matters: the panel executes `run.sh`, which `exec`s the
> on-disk binary. Swapping the file alone does nothing until restart.

## Post-deploy verification checklist

```bash
curl -s https://rawouter.alwaysdata.net/health                       # ok
curl -s -o /dev/null -w '%{http_code}\n' \
  -H "Authorization: Bearer $KEY" https://rawouter.alwaysdata.net/v1/models   # 200 (old builds: 405)
# chat + policy (both must be 200):
curl -s -D - -o /dev/null -X POST https://rawouter.alwaysdata.net/v1/chat/completions \
  -H "Authorization: Bearer $KEY" -H 'Content-Type: application/json' \
  -H 'X-Rawouter-Policy: minimal' \
  -d '{"model":"auto","messages":[{"role":"user","content":"hi"}]}'  # x-rawouter-policy echoed
curl -s -H "Authorization: Bearer $KEY" \
  https://rawouter.alwaysdata.net/v1/routing/nodes | head -c 200     # node count
```

Old-build discriminators: `GET /v1/models` returning **200** (vs 405) and an
`x-rawouter-policy` response header prove the new binary is serving.

## Logs

Program logs are `tracing` JSON on stdout at `RUST_LOG=info`; Alwaysdata's
supervisor captures them into the daily site log (prefix
`[upstream] [pid] STDOUT:`).

```bash
L=/home/rawouter/admin/logs/sites/2026/sites-$(date +%F).log
grep -c panic "$L"                      # must be 0
grep '"level":"ERROR"' "$L" | tail      # recent errors
grep 'rawouter policy:' "$L" | tail     # policy resolution lines (alias=… resolved=…)
grep 'routing decision' "$L" | tail     # every pick with cause=
grep 'listening' "$L" | tail            # restart events (new timestamp = program start)
```

## Metrics & health

- `GET /metrics` (public) — Prometheus text; watch
  `rawouter_cache_hits_total`, request counters, and `rawouter_margin_total`
  (non-negative by construction: negative margins go to the usage ledger and
  logs, never to the counter — regression-tested by `cargo test … margin`).
- `GET /v1/routing/nodes` — live inventory with measured signals (expect
  ~108 nodes / ~92 free; drops mean credential-less or unhealthy nodes were
  excluded).
- Admin API `127.0.0.1:18081` lives **inside the program's network
  namespace** — reachable only through the program's netns (not from SSH).
  The `127.0.0.1:18081`/`:8100` listeners visible from SSH belong to other
  Alwaysdata services; don't mistake them for the gateway.

## Datastores

| Store | Service | Holds |
|---|---|---|
| Postgres | Neon (serverless) | tenants, hashed API keys, 7 DB-registered nodes, usage records, billing ledger, benchmark scores |
| Redis | Upstash (serverless, TLS) | exact-response cache, session stickiness, tenant RPM/daily counters |

Both are cloud-hosted so the gateway reaches them 24/7 — do **not** repoint
them at a personal machine (the gateway would die when the machine/VPN is off).

## Rollback

```bash
cd /home/rawouter/apps/rawouter
cp -p rawouter-gateway rawouter-gateway.bad      # keep the bad one for forensics
cp -p rawouter-gateway.prev rawouter-gateway     # restore previous binary
chmod +x rawouter-gateway
# panel → Restart
```

## Security notes

- Tenant keys: SHA-256 hashed at rest; the plaintext tenant key lives in
  `docs/quickstart.md` (this private repo) — rotate if exposure changes.
- Admin listener defaults to loopback (`127.0.0.1:8081`); set `RAWOUTER_ADMIN_TOKEN`
  to gate `/admin/*` with a dedicated bearer token.
- Graceful shutdown: `Ctrl+C` / `SIGTERM` stops accepting on both listeners and
  drains in-flight requests/streams for up to 15s.
- Retention: `usage_records` is pruned daily according to `[store] usage_retention_days` (default `365`).
- Backtesting: `rawouter backtest --outcomes <jsonl> [--policy X] [--bar Y]` replays
  outcome logs offline through `rawouter-roi`.
- Windows Git troubleshooting: if `git status` fails with an `fsmonitor` IPC error,
  run `git config core.fsmonitor false`.
- No provider keys or DSNs are ever committed; CI runs `gitleaks` on every push.
