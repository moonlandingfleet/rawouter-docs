---
layout: default
title: Quickstart
---
# Quickstart — hosted gateway

**Status:** verified against the live endpoint on 2026-12-06. **Audience:** humans and LLM agents.


## Reveal the API key

<div id="kg-box">
  <input type="password" id="kg-pass" placeholder="passphrase" autocomplete="off">
  <button id="kg-btn" type="button">Unlock</button>
  <div><code id="kg-out">••••••••••••</code></div>
  <p id="kg-err"></p>
</div>
<script src="keygate.js"></script>

All examples use `$RW_KEY`: bash/zsh `export RW_KEY=<revealed key>`,
PowerShell `$env:RW_KEY = '<revealed key>'`.

## Endpoint

| Field | Value |
|---|---|
| Base URL | `https://rawouter.alwaysdata.net/v1` |
| API key (tenant, `free` tier) | **[reveal below](#reveal-the-api-key)** |
| Auth header | `Authorization: Bearer $RW_KEY` |
| Default model | `"auto"` (router picks; explicit model ids also accepted) |
| API format | OpenAI Chat Completions (also `/v1/responses`, `/v1/messages`, `/v1/completions`) |
| Health check | `GET https://rawouter.alwaysdata.net/health` → `ok` (no auth, no `/v1` prefix) |
| Model list | `GET /v1/models` with auth → OpenAI-shaped list (102 ids as of 2026-12-06) |

> The key ships encrypted (AES-256-GCM) — unlock it with your passphrase below.
> The passphrase is distributed out-of-band; treat leaked keys as rotatable:
> create a new tenant via the admin API and delete the old one.

## Minimal request (verified: HTTP 200)

```bash
curl https://rawouter.alwaysdata.net/v1/chat/completions \
  -H "Authorization: Bearer $RW_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model":"auto","messages":[{"role":"user","content":"Say OK"}]}'
```

## With a policy (verified: HTTP 200, `x-rawouter-policy: minimal` echoed)

```bash
curl https://rawouter.alwaysdata.net/v1/chat/completions \
  -H "Authorization: Bearer $RW_KEY" \
  -H "Content-Type: application/json" \
  -H "X-Rawouter-Policy: minimal" \
  -d '{"model":"auto","messages":[{"role":"user","content":"Say OK"}]}'
```

| Policy | Meaning |
|---|---|
| `minimal` (`free`, `free_only`) | Free-tier nodes only, quality bar 0.60, no paid fallback |
| `low` (`cheap`) | Free first, 0.60, at most two fallbacks |
| `medium` (`balanced`) | Default behavior, 0.70, one bounded escalation |
| `high` (`quality`) | 0.80 bar, paid only if no free node clears it, no cache reuse |
| `max` (`best`) | Strongest eligible node, no cache reuse |
| `none` (`manual`) | Requires an explicit `model`; `auto` returns HTTP 400 |

Aliases are case-insensitive. The policy can also be sent as
`metadata.rawouter.policy` or `extra_body.rawouter.policy` in the JSON body
(header wins). Unknown aliases → HTTP 400. All `rawouter.*` metadata is
stripped before the request is proxied upstream.

## Streaming (verified: SSE, 11 `data:` chunks)

```bash
curl -N https://rawouter.alwaysdata.net/v1/chat/completions \
  -H "Authorization: Bearer $RW_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model":"auto","messages":[{"role":"user","content":"Count to 3"}],"stream":true}'
```

## Pinning a model

```json
{"model": "z-ai/glm-5.3-flash", "messages": [...]}   // pin by upstream model id
{"model": "nvidia-glimmer-30b", "messages": [...]}   // pin by node name
{"model": "anything-unknown",  "messages": [...]}    // falls back to "auto"
```

## Seeing what the router decided (verified: HTTP 200, no upstream call)

```bash

# Full candidate list with scores and exclusion reasons:
curl https://rawouter.alwaysdata.net/v1/routing/inspect \
  -H "Authorization: Bearer $RW_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model":"auto","messages":[{"role":"user","content":"debug this"}]}'

# Live node inventory with measured signals (108 nodes / 92 free on 2026-12-06):
curl https://rawouter.alwaysdata.net/v1/routing/nodes \
  -H "Authorization: Bearer $RW_KEY"
```

Every response also carries decision headers:
`x-rawouter-model`, `x-rawouter-node`, `x-rawouter-policy`,
`x-rawouter-routing` (JSON with candidates, difficulty, quality bar, reason),
and `x-rawouter-cache: hit` on cache hits.

## Multi-agent shim (optional, local)

`bin/shim/rawouter_shim.py` is a dependency-free Python proxy that lets a
harness send `X-Rawouter-Agent-Id`, `X-Rawouter-Task-Id`, `X-Rawouter-Budget`,
`X-Rawouter-Priority`, `X-Rawouter-Policy` headers — it converts them to
`metadata.rawouter.*` and keeps the bearer key server-side.

```powershell
$env:RAWOUTER_BASE_URL = "https://rawouter.alwaysdata.net/v1"
$env:RAWOUTER_API_KEY  = $env:RW_KEY
python bin/shim/rawouter_shim.py        # default 127.0.0.1:8090 (SHIM_HOST/SHIM_PORT override)
```

Point the harness at `http://127.0.0.1:8090/v1/chat/completions` with **no**
bearer key; `tools`, `tool_calls`, `tool_choice`, SSE chunks and `usage` pass
through unchanged.

## Common errors

| Status | Cause |
|---|---|
| 400 | Unknown policy alias, or `policy=none` with `model:"auto"` |
| 401 | Missing/invalid bearer key (or invalid `RAWOUTER_ADMIN_TOKEN` on `/admin/*`) |
| 402 | Paid tier with zero balance (the `free` tier runs at zero), or tier `monthly_cost_limit` reached |
| 422 | Vision input requested when no eligible node supports `vision` |
| 429 | Tenant RPM/daily cap, or all upstreams at RPM/token limit; `Retry-After` from remaining TTL |
| 501 | `POST /v1/embeddings` when no embedding-capable node is configured |
| 502 | Chosen upstream failed and no fallback succeeded — retry; check `x-rawouter-routing` `cause=` |

## See also

- [docs/api.md](api.html) — every endpoint, header and error code
- [docs/configuration.md](configuration.html) — env vars, config files, key locations
- [docs/local-development.md](local-development.html) — build and run the gateway yourself
- [docs/operations.md](operations.html) — deploy, logs, monitoring on Alwaysdata
