# GrainOS 8-Layer AI Automation

This folder implements the AI runtime used by WhatsApp and dashboard flows.

## Layers
1. **System prompt** (`system-prompt.ts`) — GrainOS identity, business rules, safety.
2. **RAG** (`rag.ts`) — retrieves relevant policy chunks from `docs/v2/*` (keyword scoring now; swap to pgvector embeddings later).
3. **Tools / MCP-style** (`tools/index.ts`) — permissioned tool calls (catalogue, rates, contact lookup, orders, batch status, WhatsApp send). Add payment/MCP connectors here.
4. **Access control** (`access-control.ts`) — role-to-permission map; enforced before every tool.
5. **Guardrails** (`guardrails.ts`) — input injection/size checks, output claim/secret redaction, log redaction.
6. **Cache** (`cache.ts`) — in-memory TTL cache for RAG and simple turns (swap to Redis/KV for prod).
7. **Router** (`router.ts`) — picks fast vs smart NVIDIA model based on complexity/role.
8. **Observability** (`observability.ts`) — structured trace logs with traceId, timing, layer, errors.

## Entry point
- `agent.ts` `runAgent()` orchestrates all layers.
- API: `POST /api/ai/chat` (authenticated dashboard/ops).

## Env
- `NVIDIA_API_KEY` (required)
- `NVIDIA_BASE_URL` (default https://integrate.api.nvidia.com/v1)
- `NVIDIA_MODEL_FAST` (default meta/llama-3.1-8b-instruct)
- `NVIDIA_MODEL_SMART` (default meta/llama-3.1-70b-instruct)
- `AI_MAX_TOKENS` (default 800)
- `AI_TEMPERATURE` (default 0.2)

## Next wiring
- Connect WhatsApp webhook to `runAgent()` for inbound messages (after contact/family resolution).
- Add payment tools (Cashfree) behind `payment:write` + server-side verification.
- Move cache to Redis/Supabase KV and traces to `audit_events`/log table.
- Replace RAG keyword scorer with NVIDIA embeddings + pgvector.
