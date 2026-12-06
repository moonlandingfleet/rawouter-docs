---
layout: default
title: Configuration
---
# Configuration — env vars, config files, key locations

**Status:** verified against source (`crates/rawouter-config/src/loader.rs`,
`bin/gateway/gateway.rs`, `bin/shim/rawouter_shim.py`) 2026-12-06.
**Audience:** humans and LLM agents.

## Environment variables

### Gateway process

| Variable | Purpose | Default |
|---|---|---|
| `RAWOUTER_GATEWAY_LISTEN_ADDR` | Public API bind (`ip:port`, IPv6 bracketed) | `0.0.0.0:8080` from `config/default.toml` |
| `RAWOUTER_ADMIN_LISTEN_ADDR` | Admin API bind | `0.0.0.0:8081` |
| `RAWOUTER_POSTGRES_URL` | Postgres DSN (**required at boot** — gateway exits with `pool timed out` if unreachable) | `postgres://rawouter:password@localhost:5432/rawouter` |
| `RAWOUTER_REDIS_URL` | Redis DSN (**required at boot**) | `redis://localhost:6379` |
| `RAWOUTER_ROUTING_STRATEGY` | `benchmark` \| `round_robin` \| `latency` \| `energy` | `benchmark` |
| `RAWOUTER_SUPPLY_NODES_FILE` | Node pool TOML path | `config/supply-nodes.toml` |
| `RUST_LOG` | `tracing` filter; production uses `info` (JSON lines to stdout) | `info` |

### CLI (`rawouter` binary)

| Variable | Purpose |
|---|---|
| `RAWOUTER_ADMIN_URL` | Admin API base URL |
| `RAWOUTER_ADMIN_KEY` | Admin auth key |
| `RAWOUTER_API_KEY` | Tenant key for `tenant`/`node`/`stats` commands |
| `RAWOUTER_DEMO_KEY` | Key used by `rawouter demo` load generator |

### Shim (`bin/shim/rawouter_shim.py`)

| Variable | Purpose | Default |
|---|---|---|
| `RAWOUTER_BASE_URL` | Upstream gateway base | `http://localhost:8080/v1` |
| `RAWOUTER_API_KEY` | Tenant key, **stays server-side** (required) | (none) |
| `SHIM_HOST` | Bind address | `127.0.0.1` |
| `SHIM_PORT` | Bind port | `8090` |

### Provider keys (upstream)

Referenced from `config/supply-nodes.toml` as `${ENV_VAR}` and interpolated
at load time. A node whose variable is unset is **excluded automatically**
(no 401s in routing):

| Variable | Provider | Notes |
|---|---|---|
| `NVIDIA_API_KEY` | NVIDIA NIM | free + paid Chat models |
| `OPENROUTER_API_KEY` | OpenRouter | 470+ models, free builds |
| `TOKENPLAN_API_KEY` | TokenPlan | metered Ink Points (paid) |
| `XKIRO_API_KEY` | xKiro | 1M free tokens/day, then paid |
| `COHERE_API_KEY` | Cohere | trial: 20 rpm/model, 1k calls/month |
| `AMD_API_KEY` | AMD Radeon | paid (user confirmed: quota-limited, no spend) |
| `NUMES_API_KEY` | Numes | free `:free` ids at $0 wallet |

No provider key is ever required to *build* or *boot* the gateway — you get a
smaller node pool instead.

## Config files (loaded at startup from `config/`)

### `config/default.toml` — gateway, routing, billing

Key sections (annotated full file in the repo):

- `[gateway]` — `listen_addr`, `admin_listen_addr`, optional TLS cert/key
- `[store]` — `postgres_url`, `redis_url` (overridden by the env vars above)
- `[routing]` — strategy, health-check interval, circuit-breaker threshold,
  `prefer_free_tier`, `free_tier_buffer_pct`, `max_latency_ms`,
  adjusted-price penalties (`ttft_penalty_per_second`,
  `latency_penalty_per_second`, `error_penalty`, `rate_limit_penalty`),
  exploration (`exploration_min_share`, `exploration_competitive_factor`),
  resilience (`max_fallbacks`, `session_stickiness`, `session_ttl_secs`)
- `[intelligence]` — prompt optimization, context pruning, **exact cache**
  (`enable_exact_cache`; the `cache_similarity_threshold`/`embedding_model`
  keys are reserved — no semantic cache implementation exists)
- `[billing]` — accrual interval, currency label
- `[[tiers]]` — per-tier RPM / daily-request / monthly-cost limits

### `config/supply-nodes.toml` — the routable node pool (101 entries)

One `[[node]]` block per upstream deployment:

```toml
[[node]]
name = "nvidia-laguna-xs"          # alias clients can pin via "model"
node_type = "api"
provider = "nvidia"
model = "poolside/laguna-xs-2.1"   # upstream's exact model id
url = "https://integrate.api.nvidia.com/v1/chat/completions"
api_key = "${NVIDIA_API_KEY}"      # env interpolation — never a literal key
context_window = 131072
capabilities = ["streaming", "json_mode", "tools"]
cost_per_unit = 0.0                # provider units per 1K tokens
rpm_limit = 40                     # 0 = unlimited
capacity = 200
is_free_tier = true
```

Recognised `capabilities`: `tools`, `vision`, `json_mode`, `reasoning`,
`streaming`. Benchmark scores live in `data/benchmarks/model-cost-quality.json`
keyed by exact upstream model id (unscored nodes can't clear quality bars —
see README "Auto policies" for the current coverage caveat).

This file is **the** source of truth for what is routable; it is loaded at
startup only (restart to pick up edits).

## Where secrets live (no secrets in this doc except the tenant key)

| Secret | Location |
|---|---|
| Tenant API key | `docs/quickstart.md` (this private repo — rotate if the repo goes public) |
| Provider keys | Environment of the gateway process: `/home/rawouter/apps/rawouter/env.sh` on Alwaysdata (chmod `600`; contents never committed anywhere) |
| Neon Postgres DSN | `RAWOUTER_POSTGRES_URL` in `env.sh`; Neon dashboard for rotation |
| Upstash Redis DSN | `RAWOUTER_REDIS_URL` in `env.sh`; Upstash dashboard for rotation |
| Admin key | `RAWOUTER_ADMIN_KEY` in `env.sh` |

## CI / quality gates

`.github/workflows/ci.yml` runs on every push:
`cargo fmt --all -- --check` → `cargo clippy --workspace --all-targets -- -D warnings`
→ `cargo build --workspace --all-targets` → `cargo test --workspace`, plus a
config-sanity job that parses `config/supply-nodes.toml` and scans for
committed secrets. `.github/workflows/build-linux-gateway.yml` produces the
release Linux binary artifact (see [operations.md](operations.html)).
