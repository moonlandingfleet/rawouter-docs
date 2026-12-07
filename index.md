---
layout: default
title: rawouter docs
---

# rawouter — documentation

> Self-hosted, OpenAI-compatible LLM gateway. One endpoint in front of ~10
> free-tier providers; classifies each request, applies a quality bar, scores
> nodes by adjusted price, prefers free tiers, fails over on errors.

**The API key on this site is encrypted** — unlock it in the
[quickstart](quickstart.html#reveal-the-api-key) with the passphrase you were
given.

## Start here

| Doc | What it answers |
|---|---|
| [Quickstart](quickstart.html) | Base URL, key, first request, streaming, errors |
| [API reference](api.html) | Every endpoint, auth, headers, error codes |
| [Configuration](configuration.html) | Env vars, TOML config, secret locations |
| [Local development](local-development.html) | Build, test, run locally |
| [Operations](operations.html) | Deploy, rollback, logs, metrics |
| [Providers and models](providers-and-models.html) | Provider catalog, quotas, caps |
| [Alwaysdata provider status](alwaysdata-provider-status.html) | Dated live health snapshot |
| [Live runtime and providers](live-runtime-and-providers.html) | Dated runtime observations |
| [Agent integration](AGENTS.html) | Base URL, headers, policies, shim for coding agents |

Machine-readable index: [`/llms.txt`](llms.txt).

## For LLM agents

Fast path, in order:

1. Fetch [`/llms.txt`](llms.txt) — machine index with one line per document.
2. Fetch the linked pages as HTML — each has a stable `title:` in front
   matter and h2 sections sized for section-level retrieval.
3. Need config facts only → [configuration.html](configuration.html).
   Need endpoints/headers/status codes → [api.html](api.html).
   Need a first working request → [quickstart.html](quickstart.html).
4. Base URL `https://rawouter.alwaysdata.net/v1`; auth
   `Authorization: Bearer <key>` (key is locked behind the quickstart
   passphrase widget); default model `"auto"`, or pin any id from
   [providers-and-models](providers-and-models.html).

Content is static HTML — JS only adds copy buttons, the page TOC, and the
key-reveal widget; nothing required for reading.
