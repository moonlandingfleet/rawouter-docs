---
layout: default
title: Live runtime and providers
---

# Live rawouter runtime and provider inventory

For a provider/model-only reference with per-provider tables, see [providers-and-models.md](providers-and-models.html).

Snapshot: 2026-12-03 11:58 America/New_York (15:58 UTC). This document records the **live** system, not only what is in the source tree. No API keys or tokens are included.

## Where the live system actually runs

| Layer | Location | Notes |
|---|---|---|
| Linux gateway process | `mirf@169.254.50.2`, systemd unit `rawouter.service`, `ExecStart=/home/mirf/rawouter-target/debug/rawouter-gateway` | Runs the compiled binary. `WorkingDirectory=/home/mirf/rawouter`. |
| Live gateway config | `/home/mirf/rawouter/config/supply-nodes.toml` | 45 configured nodes after adding Kilo. Source config in this worktree currently has 37, so it is behind the live system. |
| Live provider keys/env | `/home/mirf/rawouter.env` | `chmod 600`. Referenced by config via `${...}` variables; values intentionally omitted here. |
| Live API/bind | Linux `127.0.0.1:8080`, admin `127.0.0.1:8081` | Not exposed directly to the Windows PC. |
| Windows tunnels/proxy | `:3129` outbound CONNECT proxy; Linux reverse tunnel `:3128`; API tunnel `:18080`; dashboard tunnel `:18081` | Established by `C:\Users\bryan\.rawouter\start_rawouter.ps1`. |
| Metadata shim | Windows `127.0.0.1:8090`, script `C:\Users\bryan\.rawouter\rawouter_shim.py` | Source copy: `bin/shim/rawouter_shim.py`. Harnesses should use `http://127.0.0.1:8090/v1`. |
| Desktop launcher | `C:\Users\bryan\Desktop\rawouter\rawouter.bat` | Only calls `C:\Users\bryan\.rawouter\start_rawouter.ps1`. It does **not** copy source or start the gateway binary on Linux. |
| Desktop `rawouter` folder | `C:\Users\bryan\Desktop\rawouter` | A source checkout / launcher location, not the live Linux working copy. Edits there do not change the running gateway unless separately deployed. |

After a Windows reboot, double-click `C:\Users\bryan\Desktop\rawouter\rawouter.bat`. After a Linux reboot/power loss, the launcher checks `-L 8080/health` through the authenticated tunnel and only tries a local kill/restart fallback; systemd should normally recover the gateway itself. The Linux host RTC/clock remains fragile after power loss (chrony had no usable sources), so verify time if routing/auth behaves oddly.

## HTTP endpoints

| Purpose | URL |
|---|---|
| Shim / harness base URL | `http://127.0.0.1:8090/v1` |
| Direct gateway API through tunnel | `http://127.0.0.1:18080/v1` (bypasses shim metadata injection) |
| Dashboard | `http://127.0.0.1:18081/admin/dashboard` (HTTP 401 is normal until authenticated) |
| Admin node list | `http://127.0.0.1:18081/admin/nodes` with `Authorization: Bearer <rawouter admin key>` |
| Admin stats | `http://127.0.0.1:18081/admin/stats` with the same header |
| Health | `http://127.0.0.1:18080/health` |

Shim environment (set by the launcher or when starting the shim manually):

| Variable | Value/source |
|---|---|
| `RAWOUTER_BASE_URL` | `http://127.0.0.1:18080/v1` |
| `RAWOUTER_API_KEY` | Read from `C:\Users\bryan\.local\share\opencode\auth.json` → `rawouter.key`; never printed |
| `SHIM_HOST` / `SHIM_PORT` | Defaults `127.0.0.1` / `8090` |

Runtime provider key variable names used by the live config (values omitted): `AMD_API_KEY`, `COHERE_API_KEY`, `NUMES_API_KEY`, `NVIDIA_API_KEY`, `OPENROUTER_API_KEY`, `TOKENPLAN_API_KEY`, `XKIRO_API_KEY`. Kilo uses the non-secret placeholder `anonymous` because its verified free calls were anonymous; the stored `auth.json:kilo` token was invalid.

## Live health and policy smoke tests (final checks)

- `systemctl is-active rawouter.service` → `active`, MainPID 17490; listener on `:8080` owned by that PID.
- `curl http://127.0.0.1:8080/health` → `ok`.
- Shim `/v1/models` → 52 entries (44 distinct live models + 8 policy aliases).
- `model:"auto"` + `X-Rawouter-Policy: medium` through shim → HTTP 200, routed to `mistralai/mistral-large-4-1t-a52b`, `finish_reason:"stop"`.
- `X-Rawouter-Policy: minimal` → HTTP 200, free tier `liquid/lfm-3-1.7b:free`, `finish_reason:"stop"`.
- Streaming through shim → terminal `finish_reason:"stop"`, usage object and `[DONE]` present.

Policy aliases: `auto`, `minimal`, `low`, `medium`, `high`, `max`, `none`, `manual`. Internal policy fields are stripped before forwarding upstream.

## Live provider summary

Live node count reported by `/admin/stats`: **51** across **8 provider names**. The live file config contains **45** nodes; the other **6** are duplicate admin/DB entries for already-configured OpenRouter free models. They are harmless functionally but should be deduplicated later (duplicate nodes can make per-node RPM accounting optimistic).

| Provider | Config-file nodes | Live nodes including DB duplicates | Model character |
|---|---:|---:|---|
| NVIDIA | 8 | 8 | Broad free-ish catalog through NVIDIA NIM; strong general-use pool. |
| OpenRouter | 13 | 19 | 6 curated free additions plus existing paid/free entries; 6 DB duplicates. |
| AMD | 8 | 8 | Paid/listed models; useful quality pool. |
| Cohere | 4 | 4 | Command family, free-tier flagged. |
| Numes | 4 | 4 | Free DeepSeek/GLM/Nemotron variants. |
| TokenPlan/Sage | 3 | 3 | Sage/Agents models; 10 RPM configured. |
| xKiro | 4 | 4 | Two free Qwen variants plus two paid Claude/GPT entries. |
| Kilo | 1 | 1 | Anonymous `kilo-auto/free`, 3 RPM cap; added 2026-12-03. |

### Full live node inventory

`RPM 0` means no explicit per-node RPM cap was configured for that node. `Source` indicates whether the node came from the live TOML file or an admin/DB-added entry.

| Provider | Node | Model | Free | RPM | Capacity | Source |
|---|---|---|:---:|---:|---:|---|
| amd | amd-deepseek-v4-flash | `DeepSeek-V4-Flash` | no | 0 | 200 | file |
| amd | amd-deepseek-v4.1-flash | `DeepSeek-V4.1-Flash` | no | 0 | 200 | file |
| amd | amd-gemma-4-31b-it | `Gemma-4-31B-IT` | no | 0 | 200 | file |
| amd | amd-glm-5.3-flash | `GLM-5.3-Flash` | no | 0 | 200 | file |
| amd | amd-hy4-flash | `Hy4-flash` | no | 0 | 200 | file |
| amd | amd-mimo-v2.6-flash | `MiMo-V2.6-Flash` | no | 0 | 200 | file |
| amd | amd-qwen3.8-27b | `Qwen3.8-27B` | no | 0 | 200 | file |
| amd | amd-qwen3.8-flash-next | `Qwen3.8-Flash-Next` | no | 0 | 200 | file |
| cohere | cohere-command-a | `command-a-03-2025` | yes | 20 | 100 | file |
| cohere | cohere-command-a-plus | `command-a-plus-05-2026` | yes | 20 | 100 | file |
| cohere | cohere-command-r7b | `command-r7b-12-2024` | yes | 20 | 100 | file |
| cohere | cohere-north-mini-code | `north-mini-code-1.0` | yes | 20 | 100 | file |
| numes | numes-dealignai-deepseek-uncensored-free | `dealignai/deepseek-v4.1-flash-uncensored-fp8:free` | yes | 0 | 200 | file |
| numes | numes-deepseek-v4.1-flash-free | `deepseek/deepseek-v4.1-flash:free` | yes | 0 | 200 | file |
| numes | numes-glm-5.3-free | `z-ai/glm-5.3:free` | yes | 0 | 200 | file |
| numes | numes-nemotron-ultra-free | `nvidia/nemotron-3-ultra-550b-a55b:free` | yes | 0 | 200 | file |
| nvidia | nvidia-inkling-2-small | `thinkingmachines/inkling-2-small` | yes | 40 | 200 | file |
| nvidia | nvidia-kimi-k3.1-pro | `moonshotai/kimi-k3.1-pro` | yes | 40 | 200 | file |
| nvidia | nvidia-laguna-xs | `poolside/laguna-xs-2.1` | yes | 40 | 200 | file |
| nvidia | nvidia-minimax-m3.1-flash | `minimaxai/minimax-m3.1-flash` | yes | 40 | 200 | file |
| nvidia | nvidia-mistral-large-4 | `mistralai/mistral-large-4-1t-a52b` | yes | 40 | 200 | file |
| nvidia | nvidia-nemotron-lightning-30b | `nvidia/nemotron-3.5-lightning-30b-a3b` | yes | 40 | 200 | file |
| nvidia | nvidia-nemotron-ultra-550b | `nvidia/nemotron-3-ultra-550b-a55b` | yes | 40 | 200 | file |
| nvidia | nvidia-step-5-preview | `stepfun-ai/step-5-preview` | yes | 40 | 200 | file |
| openrouter | openrouter-auto-free | `openrouter/free` | yes | 20 | 100 | admin/DB |
| openrouter | openrouter-auto-free | `openrouter/free` | yes | 20 | 100 | file |
| openrouter | openrouter-flint-latest-free | `~recursive/flint-latest:free` | yes | 20 | 100 | admin/DB |
| openrouter | openrouter-flint-latest-free | `~recursive/flint-latest:free` | yes | 20 | 100 | file |
| openrouter | openrouter-flint-v11-free | `recursive/flint-v1.1:free` | yes | 20 | 100 | admin/DB |
| openrouter | openrouter-flint-v11-free | `recursive/flint-v1.1:free` | yes | 20 | 100 | file |
| openrouter | openrouter-gemma-4-31b-free | `google/gemma-4-31b-it:free` | yes | 20 | 200 | file |
| openrouter | openrouter-glm-5.3-flash | `z-ai/glm-5.3-flash` | no | 0 | 500 | file |
| openrouter | openrouter-inkling-2-mini | `thinkingmachines/inkling-2-mini` | no | 0 | 500 | file |
| openrouter | openrouter-lfm-3-free | `liquid/lfm-3-1.7b:free` | yes | 20 | 100 | admin/DB |
| openrouter | openrouter-lfm-3-free | `liquid/lfm-3-1.7b:free` | yes | 20 | 100 | file |
| openrouter | openrouter-nemotron-lightning-free | `nvidia/nemotron-3.5-lightning:free` | yes | 20 | 200 | file |
| openrouter | openrouter-nemotron-nano-omni-free | `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free` | yes | 20 | 100 | file |
| openrouter | openrouter-nemotron-super-vl-free | `nvidia/nemotron-3.5-super-vl:free` | yes | 20 | 100 | admin/DB |
| openrouter | openrouter-nemotron-super-vl-free | `nvidia/nemotron-3.5-super-vl:free` | yes | 20 | 100 | file |
| openrouter | openrouter-nemotron-ultra-free | `nvidia/nemotron-3-ultra-550b-a55b:free` | yes | 20 | 100 | file |
| openrouter | openrouter-particle-1-free | `particle-ai/particle-1:free` | yes | 20 | 100 | admin/DB |
| openrouter | openrouter-particle-1-free | `particle-ai/particle-1:free` | yes | 20 | 100 | file |
| openrouter | openrouter-tencent-hy4-flash | `tencent/hy4-flash` | no | 0 | 500 | file |
| tokenplan | tokenplan-agents-a1 | `Agents-A1` | no | 10 | 100 | file |
| tokenplan | tokenplan-sage-a1.5 | `Sage-A1.5` | no | 10 | 100 | file |
| tokenplan | tokenplan-sage-s2.1-flash | `Sage-S2.1-Flash` | no | 10 | 100 | file |
| xkiro | xkiro-claude-haiku-5.5 | `anthropic/claude-haiku-5.5` | no | 0 | 500 | file |
| xkiro | xkiro-gpt-6.1-sol | `openai/gpt-6.1-sol` | no | 0 | 500 | file |
| xkiro | xkiro-qwen-coder-free | `qwen/qwen3-coder-plus:free` | yes | 0 | 200 | file |
| xkiro | xkiro-qwen-omni-free | `qwen/qwen3.8-omni-flash:free` | yes | 0 | 200 | file |
| kilo | kilo-auto-free | `kilo-auto/free` | yes | 3 | 50 | file + DB (`e224f74e-...`) |

### Models advertised by the shim

The shim currently lists 52 IDs: 44 distinct live upstream models plus 8 aliases (`auto`, `minimal`, `low`, `medium`, `high`, `max`, `none`, `manual`). Full live model IDs:

- `qwen/qwen3-coder-plus:free`
- `kilo-auto/free`
- `particle-ai/particle-1:free`
- `nvidia/nemotron-3.5-super-vl:free`
- `GLM-5.3-Flash`
- `thinkingmachines/inkling-2-mini`
- `north-mini-code-1.0`
- `liquid/lfm-3-1.7b:free`
- `Qwen3.8-Flash-Next`
- `command-r7b-12-2024`
- `Sage-S2.1-Flash`
- `Hy4-flash`
- `nvidia/nemotron-3-ultra-550b-a55b:free`
- `tencent/hy4-flash`
- `openrouter/free`
- `command-a-03-2025`
- `z-ai/glm-5.3:free`
- `~recursive/flint-latest:free`
- `moonshotai/kimi-k3.1-pro`
- `z-ai/glm-5.3-flash`
- `nvidia/nemotron-3.5-lightning-30b-a3b`
- `Agents-A1`
- `qwen/qwen3.8-omni-flash:free`
- `thinkingmachines/inkling-2-small`
- `DeepSeek-V4-Flash`
- `mistralai/mistral-large-4-1t-a52b`
- `DeepSeek-V4.1-Flash`
- `Sage-A1.5`
- `stepfun-ai/step-5-preview`
- `google/gemma-4-31b-it:free`
- `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free`
- `openai/gpt-6.1-sol`
- `Qwen3.8-27B`
- `poolside/laguna-xs-2.1`
- `recursive/flint-v1.1:free`
- `command-a-plus-05-2026`
- `nvidia/nemotron-3-ultra-550b-a55b`
- `Gemma-4-31B-IT`
- `minimaxai/minimax-m3.1-flash`
- `nvidia/nemotron-3.5-lightning:free`
- `dealignai/deepseek-v4.1-flash-uncensored-fp8:free`
- `deepseek/deepseek-v4.1-flash:free`
- `anthropic/claude-haiku-5.5`
- `MiMo-V2.6-Flash`
- `auto`
- `minimal`
- `low`
- `medium`
- `high`
- `max`
- `none`
- `manual`

## Source worktree config changes (2026-12-03) — NOT deployed

This worktree's `config/supply-nodes.toml` was expanded to **73 unique nodes across 12 providers**. These changes are **not** on the deployed mirf server; the live inventory above is unchanged. The Desktop checkout was not touched. Deploying them would require adding the corresponding environment variables to `/home/mirf/rawouter.env` and restarting the gateway.

- Numes: reduced to the user's final allowlist — `deepseek/deepseek-v4.1-flash:free` and `amazon/ergo-1.0:free`.
- AMD: added `Inkling-2-Mini` (paid-labeled); NVIDIA: re-enabled `z-ai/glm-5.3-flash` after a successful keyed probe.
- Inkstone/TokenPlan: added `Atria-Dawn`, `qwen3.8-27b`.
- xKiro: added 23 catalog-free models (one duplicate alias collapsed), all with conservative free flags.
- Added providers: OrcaRouter (6 free ids), TokenRouter (`deepseek/deepseek-v4.1-flash-1017-free`), Gemini (`gemini-3.5-flash-lite`), Zenmux (`z-ai/glm-4.7-flash-free`, kept **paid-labeled** because a response reported nonzero `usage.cost` despite $0 catalog pricing), SenseNova (`sensenova-6.8-flash`, `sensenova-6.8-flash-lite`).
- New env variable names (values only in the local credential store/deployment env, never in source): `ORCAROUTER_API_KEY`, `TOKENROUTER_API_KEY`, `GEMINI_API_KEY`, `ZENMUX_API_KEY`, `SENSENOVA_API_KEY`. Existing ones are reused for AMD/NVIDIA/TokenPlan/xKiro/Numes.
- OrcaRouter free capacity can intermittently return `free_rate_limited` (429), so its nodes have low RPM caps; Gemini 4.x/3.8 probes returned 503 and were deliberately not registered.
- Newly added models have no benchmark scores yet, so `high`/`max` policies will not prefer them until benchmark data is loaded.

## Providers with credentials present but not live

Credentials exist locally for these names but are deliberately **not** configured as live nodes: `aihubmix`, `bai`, `cerebras`, `deepseek`, `gmicloud`, `google`, `groq`, `kilo`, `mistral`, `nim`, `novita-ai`, `orcarouter`, `siliconflow`, `tokenrouter`, `zai`, `zenmux`, `zhipuai`. `github-copilot`, `opencode`, and `rawouter` entries are for harness/gateway use, not upstream LLM nodes.

Probe results so far:

| Provider | Result |
|---|---|
| aihubmix | Model list worked; chat later returned anti-abuse/quota text (“accounts that have not been recharged can only try 10 times”). Nodes were removed; key remains unused in env. |
| cerebras | HTTP 402. |
| deepseek | HTTP 402 insufficient balance. |
| bai | HTTP 403/400 credit/permission issues. |
| mistral | HTTP 402 subscription/budget. |
| novita-ai | HTTP 403 Cloudflare 1010. |
| tokenrouter | The older stored key returned 401 on `/v1/models`. A newly supplied key probed 200 on `deepseek/deepseek-v4.1-flash-1017-free`; that model is registered in the source worktree config only (see above), still not deployed. |
| siliconflow / zenmux / zai / zhipuai / gmicloud / orcarouter / kilo / nim / google / groq | Needs endpoint/model verification and free-tier confirmation; no live nodes yet. |

## Rate limits, promos, and failure behavior

- Router state tracks per-node `rpm_limit`/`rpm_used`, error/429 history, circuit breakers, and cooldowns, so a provider with restrictive RPM is usable if its cap is configured conservatively and alternatives exist.
- If a free promo expires or a provider suddenly requires payment, rawouter does **not** know the calendar rule. It will keep trying the node until errors/429s trip the breaker, then silently choose another eligible node. You will still get an answer; investigate logs/dashboard to notice the switch. `minimal` avoids paid escalation but cannot detect promo expiry by itself.
- To make promo windows visible would need explicit node metadata (`valid_from`, `valid_until`, promo reason) and/or alerting on circuit-breaker events. That is a source-level feature, not just a config line.
- OpenRouter's public catalog is readable without a key at `https://openrouter.ai/api/v1/models`; zero `pricing.prompt`/`pricing.completion` or a `:free` suffix identifies free entries. At discovery time there were 468 total models and 15 zero-priced. Dynamic refresh is more complex; curated additions with direct probes have been safer so far.

## Known cleanup / next steps

1. Deduplicate the 6 admin/DB OpenRouter entries that duplicate file-config nodes, then reconcile live config with source config (37 → 44+). Keep backups and verify `/admin/stats` afterward.
2. TokenRouter is now validated with a newly supplied key in the source config; deploy it only if you want that provider live.
3. Research/verify remaining local credentials against documented OpenAI-compatible endpoints; only add nodes that pass live probes.
4. Consider adding promo windows/alerting if time-limited free tiers become common.
5. Rotate any credential that was pasted into chat. Avoid storing keys in docs or source config.
