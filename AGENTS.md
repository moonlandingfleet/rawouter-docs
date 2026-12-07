---
layout: default
title: Agent integration
---

# AGENTS.md — Coding Agent Integration Guide

Audience: coding agents and harnesses (`zcode`, `opencode`, Claude Code, custom scripts).

## Endpoints & Base URL
- **Gateway**: `http://127.0.0.1:8080/v1` (OpenAI Chat Completions at `/v1/chat/completions`, Responses at `/v1/responses`, Embeddings at `/v1/embeddings`, Models at `/v1/models`).
- **Shim (optional, no client key needed)**: `http://127.0.0.1:8090/v1` via `python bin/shim/rawouter_shim.py` (keeps `RAWOUTER_API_KEY` server-side).

## Headers
- `Authorization: Bearer rw_...` (required unless using the local shim).
- `X-Rawouter-Policy`: `minimal` \| `low` \| `medium` \| `high` \| `max` \| `none` (overrides `metadata.rawouter.policy`).
- Session stickiness (keeps prompt caches warm): send `X-Rawouter-Session-Id`, `X-Session-Id`, `X-Conversation-Id`, `X-Thread-Id`, or `Thread-Id`.
- Shim-forwarded metadata headers: `X-Rawouter-Agent-Id`, `X-Rawouter-Task-Id`, `X-Rawouter-Budget`, `X-Rawouter-Priority`.

## Response Headers
- `x-rawouter-node`, `x-rawouter-model`, `x-rawouter-policy`, `x-rawouter-cache` (`hit`), `x-rawouter-routing` (JSON explainability).

## Deterministic Testing (`mock_response`)
When `[gateway] allow_mock = true`, `metadata.rawouter.mock_response` returns canned responses or forced error statuses per rung (always stripped before any real upstream call).
