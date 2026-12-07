---
layout: default
title: Providers and models
---

# rawouter providers and models

Provider/model reference only. Runtime topology, endpoints and health checks are in [live-runtime-and-providers.md](live-runtime-and-providers.html). Snapshot caveat: node tables describe the **source worktree** `config/supply-nodes.toml` (**101 nodes as of 2026-12-06**); the live gateway serves **108 nodes** = those 101 + 7 admin/DB rows (1 Kilo + 6 OpenRouter `LIVE-DUP`). Rows marked `SOURCE-ONLY` are not deployed.
No API keys are included. Credentials are referenced by **pointer only**:

- `/home/mirf/rawouter.env:${VAR}` — live Linux gateway environment variable (file is `chmod 600`).
- `auth.json:<provider>` — local OpenCode credential entry at `C:\Users\bryan\.local\share\opencode\auth.json`.
- `anonymous` — public catalog/call worked without a key.
- `none set` — no credential is known/configured.

Never paste key values into this document or source config.

## Status legend

| Status | Meaning |
|---|---|
| `LIVE` | Provider was already active in the deployed gateway; counts/tables below reflect the source config, which may be newer. |
| `SOURCE-ONLY` | Registered in the source worktree config but not deployed to the live gateway. |
| `LIVE-DUP` | Active admin/DB row duplicating a file-config node; redundant. |
| `CANDIDATE` | Verified public/documented option; not added yet. |
| `NEEDS-KEYED-TEST` | Endpoint/docs exist but account-visible free quota must be probed with your key. |
| `KEY-INVALID` | A credential exists locally but live probe returned 401/blacklist. |
| `CREDIT/QUOTA` | Credential exists but provider returned 402/403/quota/anti-abuse. |
| `NO-FREE-TIER` | No credible free tier found; do not add for a no-spend setup. |
| `UNVERIFIED` | Name/key exists locally but endpoint/model data is missing or conflicting. |
| `NOT-UPSTREAM` | Internal harness/gateway credential, not an LLM provider. |
| `EXCLUDED` | Tested and deliberately not used. |

## Free vs "paid" label — important

`is_free_tier` is a **routing label we set in config**, not something rawouter discovers from your bank or the provider. `cost_per_unit = 0.0` is also our metadata. Rawouter does not inspect your account balance or credit card.

- Nodes marked `is_free_tier = true` get free preference, and with a positive `rpm_limit` they are skipped once ~95% of that cap is used.
- Nodes marked "paid" are not blocked. They are simply not preferred as free, are used in the quality/fallback pool, and their configured cost participates in scoring penalties.
- If a node is genuinely free on your account but marked paid here, the fix is to verify it and set `is_free_tier = true` / `cost_per_unit = 0.0` in the node config. The router will then treat it as free.
- `rpm_limit = 0` means "unlimited" to rawouter, so no RPM buffer protection is applied. Prefer a conservative positive cap for new free nodes.

This matters for nodes such as xKiro's Claude/GPT entries, TokenPlan/Sage, and 3 OpenRouter entries: they are labeled paid in the current config, but "labeled paid" does **not** prove you are actually being charged. It means we have not confirmed them as free nodes in rawouter's metadata. (AMD was in this group until 2026-12-06, when you confirmed it is free with quota limits — its 9 nodes are now `is_free_tier = true`, `cost_per_unit = 0.0`.)

## Master provider list

| Provider / alias | Base or chat URL | Credential pointer | Status | Notes |
|---|---|---|---|---|
| NVIDIA NIM | `https://integrate.api.nvidia.com/v1/chat/completions` | `/home/mirf/rawouter.env:${NVIDIA_API_KEY}` | `LIVE` | 8 nodes, marked free, RPM 40; `z-ai/glm-5.3-flash` re-enabled after a successful 2026-12-03 probe. |
| OpenRouter | `https://openrouter.ai/api/v1/chat/completions` | `/home/mirf/rawouter.env:${OPENROUTER_API_KEY}` | `LIVE` | Source config: 7 curated nodes. Deployed live: 13 file nodes + 6 DB duplicates. Public model catalog reachable anonymously. |
| AMD | `https://developer.amd.com.cn/radeon/api/v1/chat/completions` | `/home/mirf/rawouter.env:${AMD_API_KEY}` | `LIVE` | 9 nodes, free with quota limits (user-confirmed 2026-12-06: no spend). Flipped to `is_free_tier = true`, `cost_per_unit = 0.0`. RPM 0 — quota exhaustion surfaces as 429 and normal fallback applies. |
| Cohere | `https://api.cohere.com/v2/chat` | `/home/mirf/rawouter.env:${COHERE_API_KEY}` | `LIVE` | 4 nodes, marked free, RPM 20. |
| Numes | `https://api.numes.ai/api/v1/chat/completions` | `/home/mirf/rawouter.env:${NUMES_API_KEY}` | `LIVE` | 2 nodes (final user allowlist), marked free, RPM 0. |
| TokenPlan / Sage / Inkstone | `https://discovery-api.intern-ai.org.cn/v1/chat/completions` | `/home/mirf/rawouter.env:${TOKENPLAN_API_KEY}` | `LIVE` | 5 nodes, marked paid, RPM 10. This is the Sage/Inkstone endpoint you supplied earlier. |
| xKiro | `https://api.xkiro.com/v1/chat/completions` | `/home/mirf/rawouter.env:${XKIRO_API_KEY}` | `LIVE` | 27 nodes: 25 free, 2 paid-labeled, RPM 0. |
| OrcaRouter | `https://api.orcarouter.ai/v1/chat/completions` | `${ORCAROUTER_API_KEY}` | `LIVE` | 6 free nodes; keyed 200 but historically `total_requests = 0` — the router rarely selects them (free capacity can intermittently 429). |
| Kilo Gateway | `https://ai-gateway.kilo.ai/api/v1` (chat `.../chat/completions`) | `anonymous` placeholder in live config | `LIVE` | `kilo-auto/free` added with 3 RPM cap; `auth.json:kilo` token was invalid. Shared-IP 200 req/hour. |
| TokenRouter | `https://api.tokenrouter.com/v1/chat/completions` | `${TOKENROUTER_API_KEY}` | `LIVE` | 1 node: `deepseek/deepseek-v4.1-flash-1017-free`, 200 with the newly supplied key. The older stored key remains invalid. |
| SiliconFlow | `https://api.siliconflow.cn/v1` | `auth.json:siliconflow` | `NEEDS-KEYED-TEST` | Docs confirm free models; real-name verification may be required; catalog is keyed. |
| Groq | `https://api.groq.com/openai/v1` | `auth.json:groq` | `NEEDS-KEYED-TEST` | OpenAI-compatible endpoint; current free eligibility not proven by public docs. |
| Google Gemini (OpenAI compat) | `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions` | `${GEMINI_API_KEY}` | `LIVE` | 5 free nodes (`gemini-3.5-flash-lite`, `gemini-4-hydrogen`, `gemini-3.8-flash`, `gemini-3.6-flash`, `gemini-3.1-flash-lite`), all keyed 200. |
| aihubmix | Endpoint not verified in this run | `auth.json:aihubmix` | `CREDIT/QUOTA` | Model list worked, chats later returned anti-abuse/quota text; excluded. |
| B.ai / bai | `https://api.b.ai/v1` | `auth.json:bai` | `CREDIT/QUOTA` | Prior 403/400 credit/permission responses. |
| Cerebras | Endpoint not verified in this run | `auth.json:cerebras` | `CREDIT/QUOTA` | Prior HTTP 402. |
| DeepSeek direct | Endpoint not verified in this run | `auth.json:deepseek` | `CREDIT/QUOTA` | Prior 402 insufficient balance. |
| Mistral | Endpoint not verified in this run | `auth.json:mistral` | `CREDIT/QUOTA` | Prior 402 subscription/budget. |
| Novita AI | Endpoint not verified in this run | `auth.json:novita-ai` | `EXCLUDED` | Prior Cloudflare 1010 block. |
| ZenMux | `https://zenmux.ai/api/v1/chat/completions` | `${ZENMUX_API_KEY}` | `LIVE` | 1 node: `z-ai/glm-4.7-flash-free`, keyed 200. Catalog says $0 but a response reported nonzero `usage.cost`, so it stays paid-labeled. |
| SenseNova | `https://token.sensenova.ai/v1/chat/completions` | `${SENSENOVA_API_KEY}` | `LIVE` | 2 nodes: `sensenova-6.8-flash` and `sensenova-6.8-flash-lite`, both keyed 200. |
| Cline Gateway | `https://api.cline.bot/api/v1/chat/completions` | `${CLINE_API_KEY}` | `LIVE` | 7 nodes (5 free, 2 cheap-paid), keyed 200 + SSE verified 2026-12-05. Non-stream responses arrive wrapped in `{"data":{...}}`; the gateway unwraps them (`unwrap_data_envelope`). |
| Agnes | `https://apihub.agnes-ai.com/v1/chat/completions` | `${AGNES_API_KEY}` | `LIVE` | 3 nodes (`agnes-3.0-flash/pro`, `agnes-2.5-flash`), keyed 200, cost metadata 0. |
| Coarena | `https://coarena.ai/api/v1/chat/completions` | `${COARENA_API_KEY}` | `LIVE` | 3 free nodes (`deepseek-v4-1-flash-1017`, `gpt-6-luna`, `gemini-3-8-flash`); `ergo-1-0` rejected by provider, skipped. 30 rpm account cap. |
| Kenari | `https://kenari.id/v1/chat/completions` | `${KENARI_API_KEY}` | `LIVE` | 3 free `:free` nodes (ernie-5.5, solar-mini-4-5, nemotron-3.5-super-vl); `glm-4-7-flash:free` timed out, skipped. |
| CrowLLM | `https://crowllm.com/v1/chat/completions` | `${CROWLLM_API_KEY}` | `LIVE` | 4 free `:free` nodes; Cloudflare blocks python-urllib UA only (gateway's reqwest UA passes). |
| UniRouter | `https://api.unorouter.com/v1/chat/completions` | `${UNOROUTER_API_KEY}` | `LIVE` | 4 free nodes added 2026-12-06 after user granted consents; 318-model catalog (152 free). Free tier = 1 req/min per model → rpm_limit=1. Paid models 403 (empty balance). |
| OpenAI | `https://api.openai.com/v1/chat/completions` | `OPENAI_API_KEY` (local Windows env only) | `CREDIT/QUOTA` | Key valid (`/v1/models` 200, 100 models) but chat returns 429 "no credits remaining". Not registered; will add nodes once billing has credit. |
| opencode | `https://opencode.ai/inference` | `OPENCODE_API_KEY` (local Windows env only) | `CREDIT/QUOTA` | Catalog lists 80 models but chat → 402 empty balance; free models 429/403 for external clients. Not registered. |
| GMI Cloud / GMICLOUD | `https://api.gmi-serving.com/v1` | `auth.json:gmicloud` | `NO-FREE-TIER` | Per-token billing; no free inference tier found. |
| Z.ai / ZhipuAI | `https://api.z.ai/api/paas/v4` / `https://open.bigmodel.cn/api/paas/v4` | `auth.json:zai`, `auth.json:zhipuai` | `NO-FREE-TIER` | Docs show low-cost/top-up and coding plan, not free API. |
| OpenGateway / MIMO | `https://opengateway.gitlawb.com/v1` | `none set` in live config | `UNVERIFIED` | Present in OpenCode config only; disabled there. |
| GitHub Copilot / OpenCode / rawouter | n/a | `auth.json:github-copilot`, `auth.json:opencode`, `auth.json:rawouter` | `NOT-UPSTREAM` | Harness/gateway credentials, not LLM supply nodes. |
| nim | `https://integrate.api.nvidia.com/v1/chat/completions` | `auth.json:nim` | `ALIAS-OF-NVIDIA` | User confirmed `nim` is NVIDIA NIM; NVIDIA is already live via `${NVIDIA_API_KEY}`. |

## Provider tables (source worktree config)

### NVIDIA NIM

URL: `https://integrate.api.nvidia.com/v1/chat/completions` · Credential: `/home/mirf/rawouter.env:${NVIDIA_API_KEY}` · All marked free · RPM 40 · Capacity 200.

| Node | Model | Status | Comment |
|---|---|---|---|
| `nvidia-inkling-2-small` | `thinkingmachines/inkling-2-small` | `LIVE` | Free-labeled general model. |
| `nvidia-kimi-k3.1-pro` | `moonshotai/kimi-k3.1-pro` | `LIVE` | Free-labeled general model. |
| `nvidia-laguna-xs` | `poolside/laguna-xs-2.1` | `LIVE` | Free-labeled small model. |
| `nvidia-minimax-m3.1-flash` | `minimaxai/minimax-m3.1-flash` | `LIVE` | Free-labeled flash model. |
| `nvidia-mistral-large-4` | `mistralai/mistral-large-4-1t-a52b` | `LIVE` | Free-labeled; used successfully by `medium` after recovery. |
| `nvidia-nemotron-lightning-30b` | `nvidia/nemotron-3.5-lightning-30b-a3b` | `LIVE` | Free-labeled, 1M context. |
| `nvidia-nemotron-ultra-550b` | `nvidia/nemotron-3-ultra-550b-a55b` | `LIVE` | Free-labeled strong general model. |
| `nvidia-step-5-preview` | `stepfun-ai/step-5-preview` | `LIVE` | Free-labeled reasoning-capable model. |
| `nvidia-glm-5.3-flash` | `z-ai/glm-5.3-flash` | `LIVE` | Re-enabled 2026-12-03; keyed chat probe succeeded (reasoning-heavy, slower short outputs). |

Note: your later NVIDIA sample used `thinkingmachines/inkling-2-small` — already covered by `nvidia-inkling-2-small`.

### OpenRouter

Chat URL: `https://openrouter.ai/api/v1/chat/completions` · Credential: `${OPENROUTER_API_KEY}` · Public catalog: `https://openrouter.ai/api/v1/models` (anonymous, currently 468 models / 15 zero-priced).

File-config nodes:

| Node | Model | Free flag | RPM | Status | Comment |
|---|---|:---:|---:|---|---|
| `openrouter-auto-free` | `openrouter/free` | yes | 20 | `LIVE` | Aggregate alias. |
| `openrouter-flint-latest-free` | `~recursive/flint-latest:free` | yes | 20 | `LIVE` | Tested. |
| `openrouter-flint-v11-free` | `recursive/flint-v1.1:free` | yes | 20 | `LIVE` | Tested; smoke-tested through shim. |
| `openrouter-gemma-4-31b-free` | `google/gemma-4-31b-it:free` | yes | 20 | `LIVE` | Free. |
| `openrouter-glm-5.3-flash` | `z-ai/glm-5.3-flash` | no | 0 | `LIVE` | Paid-labeled; verify if free on your account. |
| `openrouter-inkling-2-mini` | `thinkingmachines/inkling-2-mini` | no | 0 | `LIVE` | Paid-labeled. |
| `openrouter-lfm-3-free` | `liquid/lfm-3-1.7b:free` | yes | 20 | `LIVE` | Tested; `minimal` smoke test used it. |
| `openrouter-nemotron-lightning-free` | `nvidia/nemotron-3.5-lightning:free` | yes | 20 | `LIVE` | Free. |
| `openrouter-nemotron-nano-omni-free` | `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free` | yes | 20 | `LIVE` | Free. |
| `openrouter-nemotron-super-vl-free` | `nvidia/nemotron-3.5-super-vl:free` | yes | 20 | `LIVE` | Vision-capable free model. |
| `openrouter-nemotron-ultra-free` | `nvidia/nemotron-3-ultra-550b-a55b:free` | yes | 20 | `LIVE` | Free. |
| `openrouter-particle-1-free` | `particle-ai/particle-1:free` | yes | 20 | `LIVE` | Tested. |
| `openrouter-tencent-hy4-flash` | `tencent/hy4-flash` | no | 0 | `LIVE` | Paid-labeled. |

`LIVE-DUP` DB rows duplicate these six: `openrouter-auto-free`, `openrouter-flint-latest-free`, `openrouter-flint-v11-free`, `openrouter-lfm-3-free`, `openrouter-nemotron-super-vl-free`, `openrouter-particle-1-free`.

Current public zero-price catalog (15) and rawouter status:

| Model ID | Status | Comment |
|---|---|---|
| `~recursive/flint-latest:free` | `LIVE` | Already added. |
| `recursive/flint-v1.1:free` | `LIVE` | Already added. |
| `scaledown/toolcall:free` | `EXCLUDED` | Prior probe required tools; not chat-safe as a general node. |
| `baidu/ernie-5.5-flash-preview:free` | `NEEDS-KEYED-TEST` | Zero-priced, but keyed probe returned 429 upstream rate-limit. Retry later. |
| `liquid/lfm-3-1.7b:free` | `LIVE` | Already added. |
| `particle-ai/particle-1:free` | `LIVE` | Already added. |
| `nvidia/nemotron-3.5-super-vl:free` | `LIVE` | Already added. |
| `nvidia/nemotron-3.5-lightning:free` | `LIVE` | Already added. |
| `nvidia/nemotron-3-ultra-550b-a55b:free` | `LIVE` | Already added. |
| `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free` | `LIVE` | Already added. |
| `google/gemma-4-26b-a4b-it:free` | `NEEDS-KEYED-TEST` | Zero-priced, but keyed probe returned 429 upstream rate-limit. Retry later. |
| `google/gemma-4-31b-it:free` | `LIVE` | Already added. |
| `google/lyria-3-pro-preview` | `EXCLUDED` | Zero-priced but not chat-completions suitable. |
| `google/lyria-3-clip-preview` | `EXCLUDED` | Zero-priced but not chat-completions suitable. |
| `openrouter/free` | `LIVE` | Aggregate alias. |

### AMD

URL: `https://developer.amd.com.cn/radeon/api/v1/chat/completions` · Credential: `${AMD_API_KEY}` · Free with quota limits (user-confirmed 2026-12-06, no spend) · RPM 0 · Capacity 200.

| Node | Model | Status | Comment |
|---|---|---|---|
| `amd-deepseek-v4-flash` | `DeepSeek-V4-Flash` | `LIVE` | Free, quota-limited (2026-12-06). |
| `amd-deepseek-v4.1-flash` | `DeepSeek-V4.1-Flash` | `LIVE` | Free, quota-limited. |
| `amd-gemma-4-31b-it` | `Gemma-4-31B-IT` | `LIVE` | Free, quota-limited. |
| `amd-glm-5.3-flash` | `GLM-5.3-Flash` | `LIVE` | Free, quota-limited. |
| `amd-hy4-flash` | `Hy4-flash` | `LIVE` | Free, quota-limited. |
| `amd-mimo-v2.6-flash` | `MiMo-V2.6-Flash` | `LIVE` | Free, quota-limited. |
| `amd-qwen3.8-27b` | `Qwen3.8-27B` | `LIVE` | Free, quota-limited. |
| `amd-qwen3.8-flash-next` | `Qwen3.8-Flash-Next` | `LIVE` | Free, quota-limited. |
| `amd-inkling-2-mini` | `Inkling-2-Mini` | `LIVE` | Added 2026-12-03; free, quota-limited (was price-matched to the OpenRouter listing before the 2026-12-06 confirmation). |

### Cohere

URL: `https://api.cohere.com/v2/chat` · Credential: `${COHERE_API_KEY}` · All marked free · RPM 20 · Capacity 100.

| Node | Model | Status |
|---|---|---|
| `cohere-command-a` | `command-a-03-2025` | `LIVE` |
| `cohere-command-a-plus` | `command-a-plus-05-2026` | `LIVE` |
| `cohere-command-r7b` | `command-r7b-12-2024` | `LIVE` |
| `cohere-north-mini-code` | `north-mini-code-1.0` | `LIVE` |

### Numes

URL: `https://api.numes.ai/api/v1/chat/completions` · Credential: `${NUMES_API_KEY}` · All marked free · RPM 0 · Capacity 200.
| Node | Model | Status | Comment |
|---|---|---|---|
| `numes-dealignai-deepseek-uncensored-free` | `dealignai/deepseek-v4.1-flash-uncensored-fp8:free` | `LIVE` | Uncensored variant. |
| `numes-deepseek-v4.1-flash-free` | `deepseek/deepseek-v4.1-flash:free` | `LIVE` | Free DeepSeek. |
| `numes-glm-5.3-free` | `z-ai/glm-5.3:free` | `LIVE` | Free GLM. |
| `numes-nemotron-ultra-free` | `nvidia/nemotron-3-ultra-550b-a55b:free` | `LIVE` | Duplicate model via independent provider/quota. |

### TokenPlan / Sage / Inkstone

URL: `https://discovery-api.intern-ai.org.cn/v1/chat/completions` · Credential: `${TOKENPLAN_API_KEY}` · All marked paid · RPM 10 · Capacity 100.
| Node | Model | Status |
|---|---|---|
| `tokenplan-agents-a1` | `Agents-A1` | `LIVE` |
| `tokenplan-sage-a1.5` | `Sage-A1.5` | `LIVE` |
| `tokenplan-sage-s2.1-flash` | `Sage-S2.1-Flash` | `LIVE` |

### xKiro

URL: `https://api.xkiro.com/v1/chat/completions` · Credential: `${XKIRO_API_KEY}` · RPM 0.
| Node | Model | Free flag | Status | Comment |
|---|---|:---:|---|---|
| `xkiro-qwen-coder-free` | `qwen/qwen3-coder-plus:free` | yes | `LIVE` | Free. |
| `xkiro-qwen-omni-free` | `qwen/qwen3.8-omni-flash:free` | yes | `LIVE` | Free. |
| `xkiro-claude-haiku-5.5` | `anthropic/claude-haiku-5.5` | no | `LIVE` | Paid-labeled; quality pool. |
| `xkiro-gpt-6.1-sol` | `openai/gpt-6.1-sol` | no | `LIVE` | Paid-labeled; quality pool. |

### Kilo Gateway

URL: `https://ai-gateway.kilo.ai/api/v1/chat/completions` · Credential: non-secret placeholder `anonymous` · RPM 3 · Capacity 50.

| Node | Model | Free flag | Status | Comment |
|---|---|:---:|---|---|
| `kilo-auto-free` | `kilo-auto/free` | yes | `LIVE` | Added 2026-12-03 after successful chat probe from both Windows and Linux. Resolves upstream to `nvidia/nemotron-3-ultra-550b-a55b:free`; independent quota from direct NVIDIA node. |

The stored `auth.json:kilo` token returned `INVALID_TOKEN`, so do not use it. `Bearer anonymous` was accepted in live probes and is the configured placeholder. Shared-IP quota is 200 requests/hour; keep the low RPM cap.

### OrcaRouter (validated 2026-12-05)

URL: `https://api.orcarouter.ai/v1/chat/completions` · Credential: `${ORCAROUTER_API_KEY}` · Low RPM caps · Free-labeled. The refreshed key is valid; most free models are currently `free_rate_limited` (429). Do not probe `api.orcarouter.com`; that domain does not resolve.
| Node | Model | Status | Comment |
|---|---|---|---|
| `orcarouter-free` | `orcarouter/free` | `LIVE` | Aggregate alias; intermittent `free_rate_limited`. |
| `orcarouter-hy4-preview-free` | `tencent/hy4-preview-free` | `LIVE` | Higher allowance (50 RPM / 250 RPD at $0 spend). |
| `orcarouter-hy3-free` | `tencent/hy3-free` | `LIVE` | Free. |
| `orcarouter-deepseek-v4-flash-free` | `deepseek/deepseek-v4-flash-free` | `LIVE` | Free. |
| `orcarouter-deepseek-v4.1-flash-free` | `deepseek/deepseek-v4.1-flash-free` | `LIVE` | Free. |
| `orcarouter-glm-5.3-flash-free` | `z-ai/glm-5.3-flash-free` | `LIVE` | Free. |

### TokenRouter (validated 2026-12-03)

URL: `https://api.tokenrouter.com/v1/chat/completions` · Credential: `${TOKENROUTER_API_KEY}`.
| Node | Model | Status | Comment |
|---|---|---|---|
| `tokenrouter-deepseek-v4.1-flash-free` | `deepseek/deepseek-v4.1-flash-1017-free` | `LIVE` | Only id available on this account; keyed 200. |

### Google Gemini (validated 2026-12-05, text output only)

URL: `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions` · Credential: `${GEMINI_API_KEY}`. The refreshed key is valid. Audio, image, video, TTS and other media models are intentionally excluded.
| Node | Model | Status | Comment |
|---|---|---|---|
| `gemini-3.5-flash-lite` | `gemini-3.5-flash-lite` | `LIVE` | Keyed 200, visible `OK` content. |
| `gemini-3.1-flash-lite` | `gemini-3.1-flash-lite` | `LIVE` | Keyed 200, visible `OK` content. |
| `gemini-4-hydrogen` | `gemini-4-hydrogen` | `LIVE` | 200; no visible content at `max_tokens: 12`. |
| `gemini-3.6-flash` | `gemini-3.6-flash` | `LIVE` | 200; no visible content at `max_tokens: 12`. |
| `gemini-3.8-flash` | `gemini-3.8-flash` | `INTERMITTENT` | 200 once, read timeout once. |
`gemini-4-carbon`, `gemini-4-neon` and `gemini-3.1-pro-preview` return 429 quota errors and are not registered.

### Zenmux (validated 2026-12-03)

URL: `https://zenmux.ai/api/v1/chat/completions` · Credential: `${ZENMUX_API_KEY}` · Paid-labeled.
| Node | Model | Status | Comment |
|---|---|---|---|
| `zenmux-glm-4.7-flash` | `z-ai/glm-4.7-flash-free` | `LIVE` | Catalog says $0 but response `usage.cost` was nonzero; kept paid-labeled. |

### SenseNova (validated 2026-12-03)

URL: `https://token.sensenova.ai/v1/chat/completions` · Credential: `${SENSENOVA_API_KEY}` · Free-labeled.
| Node | Model | Status | Comment |
|---|---|---|---|
| `sensenova-6.8-flash` | `sensenova-6.8-flash` | `LIVE` | Keyed 200. |
| `sensenova-6.8-flash-lite` | `sensenova-6.8-flash-lite` | `LIVE` | Keyed 200. |

## Candidate provider tables

OrcaRouter, TokenRouter, Gemini and ZenMux are no longer candidates — their validated nodes are in the live tables above. SenseNova is live too. The remaining candidate notes below are kept for context.

### Kilo Gateway — remaining candidates (base node is already live)

Catalog: `https://ai-gateway.kilo.ai/api/v1/models` (anonymous, 465 models) · Chat: `https://ai-gateway.kilo.ai/api/v1/chat/completions`. `kilo-auto/free` is live; the rows below remain unadded.

| Model | Suggested free flag | Suggested RPM | Status | Comment |
|---|---:|---:|---|---|
| `kilo-auto/free` | yes | 3 | `LIVE` | Base node already added; resolved to NVIDIA Nemotron Ultra free. |
| `nvidia/nemotron-3.5-lightning:free` | yes | 3 | `CANDIDATE` | Verified but duplicates existing model. |
| `baidu/ernie-5.5-flash-preview:free` | yes | 3 | `NEEDS-KEYED-TEST` | Live probe returned 429 upstream rate-limit; retry later. |
| `scaledown/toolcall:free` | yes | 3 | `NEEDS-KEYED-TEST` | Requires tools; not chat-safe generally. |
| `recursive/flint-v1.1:free` | yes | 3 | `CANDIDATE` | Duplicate of existing OpenRouter model. |

Shared-IP quota: 200 requests/hour. Use only one or two nodes with low RPM caps; do not add many Kilo nodes at once.

### Other credentialed / uncertain providers

| Provider | Candidate model IDs / endpoint notes | Status | Why not live yet |
|---|---|---|---|
| SiliconFlow | `https://api.siliconflow.cn/v1`; keyed `/models`; free models documented but IDs not confirmed | `NEEDS-KEYED-TEST` | Real-name verification may gate free models. |
| Groq | `https://api.groq.com/openai/v1`; `openai/gpt-oss-120b`, `openai/gpt-oss-20b`, `qwen/qwen3.8-27b` | `NEEDS-KEYED-TEST` | Rate limits documented, free eligibility not proven. |
| Google Gemini | `https://generativelanguage.googleapis.com/v1beta/openai`; text-only models validated 2026-12-05 | `LIVE` | Validated text nodes are registered above; quota-limited and media models are excluded. |
| aihubmix | 658-model catalog seen; many `:free` IDs | `CREDIT/QUOTA` | Quota/anti-abuse text after initial successes. |
| B.ai / bai | `deepseek-v4-flash`, `hy3`, `mimo-v2.5`, `glm-5.3-flash`, `qwen3.8-flash` | `CREDIT/QUOTA` | Prior 403/400 credit issues. |
| Cerebras | endpoint/model unresolved | `CREDIT/QUOTA` | Prior 402. |
| DeepSeek direct | endpoint/model unresolved | `CREDIT/QUOTA` | Prior 402 insufficient balance. |
| Mistral | `mistral-large-latest` → 403 `tier_not_allowed`; `mistral-small-latest` → 402 subscription/budget | `CREDIT/QUOTA` | No free tier confirmed. |
| OpenCode inference | `https://opencode.ai/zen/v1` | `BLOCKED` | Cloudflare 1010 through the proxy. |
| Novita AI | endpoint/model unresolved | `EXCLUDED` | Cloudflare 1010 block. |
| ZenMux | `https://zenmux.ai/api/v1`; `z-ai/glm-4.7-flash-free` is live but paid-labeled | `LIVE (PAID-LABELED)` | Nonzero response `usage.cost` despite $0 catalog pricing. |
| SenseNova | `https://token.sensenova.ai/v1`; both 6.8 flash ids are live | `LIVE` | Registered 2026-12-03. |
| GMI Cloud | `https://api.gmi-serving.com/v1` | `NO-FREE-TIER` | Per-token billing only. |
| Z.ai / ZhipuAI | `glm-5.4`, `glm-5.3-flash`, `glm-5.3-flashx`; `glm-4.7-flash` returned 401 | `NO-FREE-TIER` | Low-cost/top-up, not free; supplied direct key rejected. |
| OpenGateway / MIMO | `https://opengateway.gitlawb.com/v1`; `mimo-v2.5-pro` | `UNVERIFIED` | Disabled in OpenCode; no live key/config. |
| nim (local credential name) | Same NVIDIA NIM endpoint | `ALIAS-OF-NVIDIA` | User confirmed it is NVIDIA NIM. |


## OpenRouter public-catalog workflow

Yes, we can read the catalog ourselves: `GET https://openrouter.ai/api/v1/models` works anonymously through the existing proxy. Filter rule: `pricing.prompt == "0" && pricing.completion == "0"` (plus a `:free` suffix as a secondary hint). That produced 15 models in the latest pull. This is how the curated additions were selected.

It is **not** automatically refreshed by the gateway. To add a new one, we still need to:
1. Probe the exact model with the live OpenRouter key (catalog presence does not guarantee account access).
2. Add a node via admin API and append a managed block to `/home/mirf/rawouter/config/supply-nodes.toml` with `is_free_tier = true`, `cost_per_unit = 0.0`, and a conservative `rpm_limit`.
3. Verify through shim, then update this document.

A scheduled discovery job is possible but more complex; it would need safety rules so a zero-priced but chat-incompatible model (e.g. Lyria or tool-only models) is not auto-added.

## Research notes: RouteLLM / LiteLLM

Your large `C:\Users\bryan\Desktop\rawouter\researchrouter.txt` dump contains LiteLLM Router material on load balancing, retries, cooldowns and fallbacks. Rawouter already applies those ideas: scored routing, RPM/429 penalties, circuit breakers, bounded fallbacks, session stickiness and free-tier preference. I did not find a distinct RouteLLM document in that file, so treat any RouteLLM-specific tuning as a separate research task if you want to pursue it.
