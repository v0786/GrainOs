import { getAIConfig } from "./config";
import { ChatMessage, ToolDefinition } from "./types";

export interface NvidiaChatResponse {
  content: string;
  toolCalls?: Array<{ id: string; name: string; arguments: Record<string, unknown> }>;
  usage?: { promptTokens?: number; completionTokens?: number; totalTokens?: number };
  raw?: unknown;
}

export async function nvidiaChat(params: {
  model: string;
  messages: ChatMessage[];
  tools?: ToolDefinition[];
  temperature?: number;
  maxTokens?: number;
}): Promise<NvidiaChatResponse> {
  const cfg = getAIConfig();
  if (!cfg.nvidiaApiKey) throw new Error("NVIDIA_API_KEY is not set");

  const body: Record<string, unknown> = {
    model: params.model,
    messages: params.messages.map((m) => ({
      role: m.role,
      content: m.content,
      ...(m.name ? { name: m.name } : {}),
      ...(m.tool_call_id ? { tool_call_id: m.tool_call_id } : {}),
    })),
    temperature: params.temperature ?? cfg.temperature,
    max_tokens: params.maxTokens ?? cfg.maxTokens,
    stream: false,
  };

  if (params.tools && params.tools.length > 0) {
    body.tools = params.tools.map((t) => ({
      type: "function",
      function: {
        name: t.name,
        description: t.description,
        parameters: t.parameters,
      },
    }));
    body.tool_choice = "auto";
  }

  const res = await fetch(`${cfg.nvidiaBaseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.nvidiaApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const raw = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (raw as any)?.error?.message || (raw as any)?.detail || `NVIDIA API error ${res.status}`;
    throw new Error(msg);
  }

  const choice = (raw as any)?.choices?.[0];
  const message = choice?.message || {};
  const content = typeof message.content === "string" ? message.content : "";
  const toolCalls = Array.isArray(message.tool_calls)
    ? message.tool_calls.map((tc: any) => ({
        id: tc.id || `tc_${Math.random().toString(36).slice(2)}`,
        name: tc.function?.name || tc.name,
        arguments: safeParseArgs(tc.function?.arguments || tc.arguments),
      }))
    : undefined;

  return {
    content,
    toolCalls,
    usage: {
      promptTokens: (raw as any)?.usage?.prompt_tokens,
      completionTokens: (raw as any)?.usage?.completion_tokens,
      totalTokens: (raw as any)?.usage?.total_tokens,
    },
    raw,
  };
}

function safeParseArgs(input: unknown): Record<string, unknown> {
  if (!input) return {};
  if (typeof input === "object") return input as Record<string, unknown>;
  if (typeof input === "string") {
    try { return JSON.parse(input); } catch { return { _raw: input }; }
  }
  return {};
}
