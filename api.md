---
layout: default
title: API reference
---

# API reference

**Status:** verified 2026-12-06 against source (`crates/rawouter-core/src/gateway.rs`)
and the live endpoint. **Audience:** humans and LLM agents.

## Authentication

All request endpoints require a tenant API key:

```
Authorization: Bearer rw_<40 hex chars>
```

Keys are stored server-side as SHA-256 hashes and looked up per request.
Tenant tier + balance attach to the request; a paid tier with zero balance
gets **HTTP 402** before any upstream call. Exceptions: `GET /health` and
`GET /metrics` are unauthenticated.

## Public request endpoints (both ports; unknown paths fall back to a
body-shape-aware handler)

| Method + path | Format |
|---|---|
| `POST /v1/chat` | OpenAI Chat Completions |
| `POST /v1/chat/completions` | OpenAI Chat Completions |
| `POST /v1/completions` | OpenAI Completions |
| `POST /v1/responses` | OpenAI Responses (tools, `function_call`, `input_image`, incremental SSE) |
| `POST /v1/messages` | Anthropic Messages (`max_tokens`, `stop_sequences`, `tools`/`tool_use`, incremental SSE) |
| `POST /v1/embeddings` | Pass-through to nodes with `embeddings` capability / `kind = "embedding"`, or HTTP `501` JSON error |
| `GET  /v1/models` | OpenAI-shaped inventory built from registered nodes |
| `GET  /health` | `ok` — note: root path, **not** `/v1/health` |
| `GET  /metrics` | Prometheus text exposition |

## Routing / introspection

| Method + path | Auth | Purpose |
|---|---|---|
| `POST /v1/routing/inspect` | bearer | Explain a would-be routing decision: every candidate with score, adjusted price, selection share, and exclusion reason. **No upstream call is made.** |
| `GET /v1/routing/nodes` | bearer | Live node inventory + measured signals (108 nodes / 92 free on 2026-12-06) |

## Agents

| Method + path | Purpose |
|---|---|
| `GET /v1/agents` | List specialist worker catalog |
| `POST /v1/route` | Route a task description (returns chosen node) |
| `POST /v1/agents/:id/tasks` | Run a specialist agent task |

## Request fields worth knowing

| Field | Values / behavior |
|---|---|
| `model` | `"auto"` (router decides), upstream model id (pin), node name (pin); unknown ids fall back to `auto` |
| `messages` | OpenAI chat messages; `stream: true` supported on every format |
| `metadata.rawouter.policy` | Policy alias (alternative to the header) |
| `extra_body.rawouter.policy` | Policy alias (alternative to the header) |
| `provider` | OpenRouter-compatible preference object: `only`, `ignore`, `order`, `sort` (`price`\|`throughput`\|`latency`), `max_price`, `require_parameters` |
| `tools`, `tool_choice`, `response_format` | Parsed as **hard capability gates** — a request needing tools never reaches a tool-less node |

### Policies

Header `X-Rawouter-Policy: minimal|low|medium|high|max|none` (aliases in
[quickstart.md](quickstart.html)). Header wins over body. Unknown alias → 400.
`none` + `model:"auto"` → 400. Internal `rawouter.*` fields are **stripped
before proxying upstream**; unrelated `metadata` keys are preserved.

## Response headers

| Header | Meaning |
|---|---|
| `x-rawouter-model` | Upstream model id actually used |
| `x-rawouter-node` | Node name actually used |
| `x-rawouter-policy` | Resolved policy alias (echoed) |
| `x-rawouter-routing` | JSON: candidates, difficulty, domain, quality bar, reason, `cause=` (failover/policy detail) |
| `x-rawouter-cache` | `hit` on exact-cache hits |

On streamed responses these headers are sent before the SSE body begins.

## Error model

| Status | When |
|---|---|
| `400` | Invalid policy alias; `policy=none` with `model:"auto"` |
| `401` | Missing/invalid tenant key (or invalid `RAWOUTER_ADMIN_TOKEN` on `/admin/*`) |
| `402` | Paid tier with zero balance, or tier `monthly_cost_limit` reached |
| `422` | Vision input requested (`image_url` / `input_image` / `type: "image"`) when no eligible node supports `vision` |
| `429` | Tenant RPM/daily cap, or all eligible upstreams at RPM/token limit (`Retry-After` from remaining TTL) |
| `501` | `POST /v1/embeddings` when no embedding-capable node is configured |
| `502` | All candidates failed (see `cause=` in `x-rawouter-routing`); failure classes: `rate_limited`, `context_overflow`, `content_policy`, `no_credit`, `server_error`, `generic` |

## Session stickiness

Conversations fingerprint to the same upstream for `session_ttl_secs`
(default 600). Harnesses can pin explicitly with `X-Rawouter-Session-Id`,
`X-Session-Id`, `X-Conversation-Id`, `X-Thread-Id`, or `Thread-Id`.

## Admin API

Bound separately from the public API (`gateway.admin_listen_addr`;
code default `127.0.0.1:8081` — loopback only). When `RAWOUTER_ADMIN_TOKEN`
is set, `/admin/*` endpoints require `Authorization: Bearer <RAWOUTER_ADMIN_TOKEN>`.

| Method + path | Purpose |
|---|---|
| `GET /admin/dashboard` | Live HTML dashboard |
| `GET /admin/stats` | Request counts, free-tier rate, margin |
| `GET/POST /admin/nodes`, `DELETE /admin/nodes/:id` | Supply-node CRUD |
| `GET/POST /admin/tenants`, `PUT /admin/tenants/:name/tier` | Tenant CRUD / tier changes |
| `GET /admin/roi` | Cost-savings simulation |

`/v1/routing/inspect` and `/v1/routing/nodes` are also mounted on the admin
port for operator use.

## Shim-only endpoints (local Python shim, port 8090)

The shim forwards `/v1/chat/completions`, `/v1/models`, `/v1/completions`,
`/v1/responses`, `/v1/embeddings` and converts these headers into
`metadata.rawouter.*`: `X-Rawouter-Agent-Id`, `X-Rawouter-Task-Id`,
`X-Rawouter-Budget`, `X-Rawouter-Priority`, `X-Rawouter-Policy`
(plus pass-through of the session-id headers listed above).
See [quickstart.md](quickstart.html#multi-agent-shim-optional-local).
