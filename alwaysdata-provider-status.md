---
layout: default
title: Alwaysdata provider status
---

# alwaysdata provider and model status

Snapshot: 2026-12-05 16:15 ET. Probed from the alwaysdata host with the provider keys currently present in `/home/rawouter/apps/rawouter/env.sh`. A node counts as **available** when a minimal chat request (`max_tokens: 12`) returned HTTP 200 through the configured OpenAI-compatible endpoint. This is a live reachability check, not a quality or sustained-capacity benchmark. Text-only Gemini models are registered; audio, image, video and TTS models are not.

## Summary

| Provider | Configured nodes | Available | Blocked reason |
| --- | ---: | ---: | --- |
| AMD | 9 | 9 | — |
| Cohere | 4 | 4 | — (the `/models` probe returned 401, but chat works) |
| Numes | 2 | 2 | — |
| NVIDIA | 8 | 6 | 2 request timeouts |
| OpenRouter | 7 | 6 | 1 free-tier daily cap (429) |
| SenseNova | 2 | 2 | — |
| TokenPlan | 5 | 5 | — |
| TokenRouter | 1 | 1 | — |
| Gemini | 5 | 4 | `gemini-3.8-flash` returned 200 once and timed out once; 3 newer models are quota-limited (429) and not registered |
| OrcaRouter | 6 | 1 | 5 free-capacity 429s (key is now valid) |
| xKiro | 27 | 0 | 25 free-quota 429s; 2 premium models require a paid plan (403) |
| ZenMux | 1 | 0 | 403 `api_key_source: payg` — no permission on the advertised free model |
| **Total** | **77** | **40** | **37 blocked** |

## Available models

- **AMD** (9): `Hy4-flash`, `MiMo-V2.6-Flash`, `DeepSeek-V4.1-Flash`, `DeepSeek-V4-Flash`, `GLM-5.3-Flash`, `Qwen3.8-Flash-Next`, `Qwen3.8-27B`, `Gemma-4-31B-IT`, `Inkling-2-Mini`
- **Cohere** (4): `command-a-plus-05-2026`, `command-a-03-2025`, `command-r7b-12-2024`, `north-mini-code-1.0`
- **Numes** (2): `deepseek/deepseek-v4.1-flash:free`, `amazon/ergo-1.0:free`
- **NVIDIA** (6): `poolside/laguna-xs-2.1`, `stepfun-ai/step-5-preview`, `nvidia/nemotron-3.5-lightning-30b-a3b`, `nvidia/nemotron-3-ultra-550b-a55b`, `moonshotai/kimi-k3.1-pro`, `mistralai/mistral-large-4-1t-a52b`
- **OpenRouter** (6): `nvidia/nemotron-3.5-lightning:free`, `nvidia/nemotron-3-ultra-550b-a55b:free`, `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free`, `z-ai/glm-5.3-flash`, `tencent/hy4-flash`, `thinkingmachines/inkling-2-mini`
- **SenseNova** (2): `sensenova-6.8-flash`, `sensenova-6.8-flash-lite`
- **TokenPlan** (5): `Sage-S2.1-Flash`, `Sage-A1.5`, `Agents-A1`, `Atria-Dawn`, `qwen3.8-27b`
- **TokenRouter** (1): `deepseek/deepseek-v4.1-flash-1017-free`
- **Gemini** (5 configured, 4 reliably available): `gemini-3.5-flash-lite`, `gemini-4-hydrogen`, `gemini-3.6-flash`, `gemini-3.1-flash-lite`; `gemini-3.8-flash` is registered but intermittent (one 200 and one timeout). Only `gemini-3.5-flash-lite` and `gemini-3.1-flash-lite` produced visible `OK` content in the minimal probe.
- **OrcaRouter** (1): `tencent/hy4-preview-free` (200; empty visible content with `max_tokens: 12`).

## Unavailable models and why

- **NVIDIA** — `z-ai/glm-5.3-flash`, `minimaxai/minimax-m3.1-flash`: upstream read timed out with a 24-second retry. Likely latency/health, not credentials; retry later.
- **OpenRouter** — `google/gemma-4-31b-it:free`: `429 free-models-per-day`. Quota resets daily; other OpenRouter free models remain available.
- **xKiro** — all 25 `:free` models returned the daily free-token quota 429. `anthropic/claude-haiku-5.5` and `openai/gpt-6.1-sol` returned 403 requiring an active paid plan. No xKiro node is usable on the current account today.
- **OrcaRouter** — the fresh key is valid. `orcarouter/free`, `tencent/hy3-free`, `deepseek/deepseek-v4-flash-free`, `deepseek/deepseek-v4.1-flash-free`, and `z-ai/glm-5.3-flash-free` return 429 `free_rate_limited`; retry after capacity resets. The configured domain is `api.orcarouter.ai`; `api.orcarouter.com` does not resolve.
- **Gemini** — the fresh key is valid. `gemini-4-carbon`, `gemini-4-neon`, and `gemini-3.1-pro-preview` return 429 quota errors and were not registered. Media, TTS, audio, image and video models were deliberately excluded because this slice is text-output only.
- **ZenMux** — `z-ai/glm-4.7-flash-free`: 403 `You have no permission to access this resource (api_key_source: payg)`. Keep this node labeled paid; it must not be used for free-only policies.

## Notes

- The probe used one request per node. Some 200 responses reported usage but no visible `content` with `max_tokens: 12`; that is likely a short-output/reasoning artifact rather than a routing failure.
- Quality blocking is separate from reachability: models without benchmark scores still score 0 against the 0.60/0.70/0.80 quality bars and will not win higher-quality routes until scored.
- Keys in chat or in this host's `env.sh` should be treated as exposed; rotate the gateway bearer key and any provider key that was pasted into chat.

## Delivery status

`RAWOUTER_POSTGRES_URL` (Neon) and `RAWOUTER_REDIS_URL` (Upstash) are now set in the remote `env.sh`. A scratch start on `127.0.0.1:18080` (admin `18081`) succeeded: Postgres connected/migrated, Redis connected, 7 database nodes + 77 file nodes loaded (84 candidates; the scratch run used the earlier 73-node config), `/health` returned 200, and a keyed `model:"auto"` chat with `X-Rawouter-Policy: low` returned 200 routed to `openrouter-tencent-hy4-flash`. The scratch process was stopped afterward; no production service was restarted.

Two observations show the deployed binary predates the source changes in this branch: `/v1/models` returned 405 (source defines the route), and no `rawouter policy: alias=...` info log was emitted for the header (source logs it). Rebuild/redeploy is needed before policy behavior can be verified live.

Public `https://rawouter.alwaysdata.net/health` is still 404 because the alwaysdata site/user-program is not mapped to the gateway on the intended port; that panel-side step remains.
