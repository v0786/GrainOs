import { AIRequest, AIResponse, ChatMessage, ToolCall } from "./types";
import { getAIConfig, assertAIConfigured } from "./config";
import { GRAINOS_SYSTEM_PROMPT } from "./system-prompt";
import { checkUserInput, checkModelOutput } from "./guardrails";
import { retrieveContext, formatContext } from "./rag";
import { routeRequest } from "./router";
import { cacheGet, cacheSet, cacheKey, TTL } from "./cache";
import { createTraceId, logEvent, withTiming } from "./observability";
import { nvidiaChat } from "./nvidia";
import { TOOL_DEFINITIONS, executeTool } from "./tools";

const MAX_TOOL_ROUNDS = 3;

export async function runAgent(req: AIRequest): Promise<AIResponse> {
  const traceId = createTraceId();
  const started = Date.now();
  const cfg = getAIConfig();

  logEvent({ traceId, at: new Date().toISOString(), layer: "api", name: "agent.start", ok: true, meta: { orgId: req.orgId, role: req.actorRole, channel: req.channel } });

  // 5. Guardrails (input)
  const lastUser = [...req.messages].reverse().find((m) => m.role === "user")?.content || "";
  const inputCheck = checkUserInput(lastUser);
  if (!inputCheck.ok) {
    logEvent({ traceId, at: new Date().toISOString(), layer: "guardrail", name: "input.blocked", ok: false, meta: { reason: inputCheck.reason } });
    return { reply: "Sorry, I can't process that message. Please rephrase or contact support.", model: "none", route: "blocked", cached: false, toolCalls: [], traceId, blocked: true, blockReason: inputCheck.reason };
  }

  // 6. Cache (only for simple, non-tool, customer read-like turns)
  const cacheable = req.actorRole === "customer" && req.messages.length <= 2 && lastUser.length < 200;
  const cKey = cacheKey(["agent", req.orgId, req.actorRole, lastUser]);
  if (cacheable) {
    const hit = cacheGet<AIResponse>(cKey);
    if (hit) {
      logEvent({ traceId, at: new Date().toISOString(), layer: "cache", name: "hit", ok: true });
      return { ...hit, cached: true, traceId };
    }
  }

  // 7. Router
  const route = routeRequest(req);
  logEvent({ traceId, at: new Date().toISOString(), layer: "router", name: "decision", ok: true, meta: { model: route.model, reason: route.reason } });

  // 2. RAG
  const chunks = await withTiming(traceId, "rag", "retrieve", () => retrieveContext(lastUser, 4));
  const context = formatContext(chunks);

  // 1. System prompt + context
  const system: ChatMessage = {
    role: "system",
    content: `${GRAINOS_SYSTEM_PROMPT}\n\n## Retrieved policy context (authoritative for this turn)\n${context}\n\n## Runtime context\n- orgId: ${req.orgId}\n- role: ${req.actorRole}\n- channel: ${req.channel}\n- familyId: ${req.familyId || "unknown"}\n- contactPhone: ${req.contactPhone || "unknown"}\n- now: ${new Date().toISOString()}`,
  };

  // 4. Access control is enforced inside tool execution (layer 3)
  // 3. Tools + model loop
  assertAIConfigured();
  const messages: ChatMessage[] = [system, ...req.messages.filter((m) => m.role !== "system")];
  const toolCallsMade: ToolCall[] = [];
  let finalReply = "";
  let usage: AIResponse["usage"];

  for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
    const result = await withTiming(traceId, "model", "chat", () =>
      nvidiaChat({
        model: route.model,
        messages,
        tools: TOOL_DEFINITIONS,
        temperature: route.temperature,
        maxTokens: route.maxTokens,
      }),
      { round, model: route.model }
    );

    usage = result.usage;
    const calls = result.toolCalls || [];

    if (calls.length === 0) {
      finalReply = result.content || "";
      break;
    }

    // Record assistant tool-call message (simplified for providers expecting content)
    messages.push({ role: "assistant", content: result.content || "" });

    for (const call of calls) {
      toolCallsMade.push({ id: call.id, name: call.name, arguments: call.arguments });
      let toolOutput = "";
      try {
        toolOutput = await withTiming(traceId, "tool", call.name, () => executeTool(call.name, call.arguments, req), { args: call.arguments });
      } catch (err) {
        toolOutput = JSON.stringify({ error: err instanceof Error ? err.message : "Tool failed" });
        logEvent({ traceId, at: new Date().toISOString(), layer: "access", name: "tool.denied_or_failed", ok: false, meta: { tool: call.name }, error: err instanceof Error ? err.message : String(err) });
      }
      // Feed tool result back. Use "tool" role with name for OpenAI-compatible APIs.
      messages.push({ role: "tool", name: call.name, tool_call_id: call.id, content: toolOutput });
    }

    if (round === MAX_TOOL_ROUNDS) {
      finalReply = result.content || "I've gathered the information. Please confirm the next step.";
    }
  }

  // 5. Guardrails (output)
  const outCheck = checkModelOutput(finalReply);
  if (!outCheck.ok) {
    logEvent({ traceId, at: new Date().toISOString(), layer: "guardrail", name: "output.blocked", ok: false, meta: { reason: outCheck.reason } });
    finalReply = outCheck.redacted || "I can help with that. Please contact GrainOS support for confirmation.";
  } else if (outCheck.redacted) {
    finalReply = outCheck.redacted;
  }

  const response: AIResponse = {
    reply: finalReply.trim() || "How can I help you with GrainOS today?",
    model: route.model,
    route: route.reason,
    cached: false,
    toolCalls: toolCallsMade,
    usage,
    traceId,
  };

  if (cacheable && !toolCallsMade.length) {
    cacheSet(cKey, response, TTL.short);
  }

  logEvent({ traceId, at: new Date().toISOString(), layer: "api", name: "agent.done", ok: true, meta: { durationMs: Date.now() - started, toolCalls: toolCallsMade.length, model: route.model } });
  return response;
}
