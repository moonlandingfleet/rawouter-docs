---
layout: default
title: Local development
---
# Local development — build, test, run

**Status:** verified on Windows 11 with Rust 1.94.0 on 2026-12-06.
**Audience:** humans and LLM agents.

## Prerequisites

- Rust toolchain (`cargo 1.94.0` verified; anything recent should work)
- Docker (for local Postgres + Redis) — or point at any reachable instances
- Python 3 (only for the shim and its tests — stdlib only, no pip installs)

## Build and test

```powershell
cargo build --workspace --all-targets        # what CI builds
cargo fmt --all -- --check                   # CI gate 1
cargo clippy --workspace --all-targets -- -D warnings   # CI gate 2
cargo test --workspace                       # CI gate 3 (full suite)
```

Focused regression suites (fast, useful when touching routing/policy code):

```powershell
cargo test -p rawouter-core --lib policy      # 17 tests (policy aliases → pool/cache behavior)
cargo test -p rawouter-core --lib margin      # 1 test  (Prometheus counter never goes negative)
python bin/shim/test_rawouter_shim.py        # shim header-injection + passthrough (unittest)
```

`.github/workflows/ci.yml` runs exactly these gates; a config-sanity job also
parses `config/supply-nodes.toml` and scans the diff for committed secrets.

## Run the gateway locally

```powershell

# 1. Databases (gateway hard-requires both at boot — it exits with

#    "failed to connect to PostgreSQL / pool timed out" otherwise):
docker compose up -d postgres redis

# 2. Optional provider keys — unset keys just shrink the node pool:
$env:NVIDIA_API_KEY = "nvapi-..."     # see docs/configuration.md for the full list

# 3. Start:
cargo run --bin rawouter-gateway

#    Public API  http://localhost:8080

#    Admin API   http://localhost:8081   (unauthenticated — loopback only)

# 4. Create a tenant to get a key:
curl -X POST http://localhost:8081/admin/tenants `
  -H "Content-Type: application/json" `
  -d '{"name":"my-app","tier":"free"}'   # → returns rw_... key

# 5. Use it exactly like the hosted API:
curl http://localhost:8080/v1/chat/completions `
  -H "Authorization: Bearer rw_..." -H "Content-Type: application/json" `
  -d '{"model":"auto","messages":[{"role":"user","content":"hi"}]}'
```

Port overrides without editing config: `RAWOUTER_GATEWAY_LISTEN_ADDR`,
`RAWOUTER_ADMIN_LISTEN_ADDR`, `RAWOUTER_POSTGRES_URL`, `RAWOUTER_REDIS_URL`
(see [configuration.md](configuration.html)).

## Boot requirements & known failure modes

| Symptom | Cause | Fix |
|---|---|---|
| `TOML parse error … duplicate key` | Invalid `config/default.toml` | Fixed in `c3b1cdc`; keep TOML keys unique |
| `failed to connect to PostgreSQL / pool timed out` | PG down/unreachable | Start Docker PG or set `RAWOUTER_POSTGRES_URL` (e.g. a Neon branch) |
| Redis connection error | Redis down/unreachable | Start Docker Redis or set `RAWOUTER_REDIS_URL` |
| Node missing from `/v1/routing/nodes` | Its `${ENV_VAR}` key is unset | Expected — credential-less nodes are excluded automatically |
| Windows build issues | none known | Workspace compiles clean on Windows 11 / Rust 1.94.0 |

You do **not** need any provider key to boot: no keys = tiny pool, but the
gateway, admin API, health and model listing all work.

> **Tip for a keyless smoke test:** run with only Docker PG+Redis and no
> provider keys; requests will fail-over out of candidates (502) — that's
> correct behavior with an empty pool, not a bug.

## Mock upstream for tests

`bin/mockllm/` is a tiny OpenAI-compatible mock node used by the integration
tests as a controllable upstream (latency/error injection) — use it instead of
burning real provider quota when testing failover paths.

## Shim development

```powershell
$env:RAWOUTER_BASE_URL = "http://localhost:8080/v1"
$env:RAWOUTER_API_KEY  = "rw_..."
python bin/shim/rawouter_shim.py            # 127.0.0.1:8090 by default
python bin/shim/test_rawouter_shim.py       # unit tests, no network
```

## Layout (which crate does what)

`rawouter-core` gateway/pipeline · `rawouter-energy` node model + strategies ·
`rawouter-intelligence` classification/caching/benchmarks · `rawouter-config`
TOML loading · `rawouter-store` Postgres/Redis · `rawouter-tenants` keys/auth ·
`rawouter-billing` usage/margin · `rawouter-roi` simulation · `rawouter-agents`
specialist catalog · `rawouter-cli` CLI. Details in the README.
