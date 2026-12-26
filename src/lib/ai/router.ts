import { AIRequest } from "./types";
import { getAIConfig } from "./config";

export interface RouteDecision {
  model: string;
  reason: string;
  maxTokens: number;
  temperature: number;
}

const COMPLEX_PATTERNS = [
  /quote|pricing|price|margin|cost|profit/i,
  /batch|consolidat|threshold|eligib/i,
  /refund|payment|reconcil/i,
  /complaint|dispute|defect|contaminat/i,
  /why|explain|compare|analy/i,
];

export function routeRequest(req: AIRequest): RouteDecision {
  const cfg = getAIConfig();
  const lastUser = [...req.messages].reverse().find((m) => m.role === "user")?.content || "";
  const isComplex = COMPLEX_PATTERNS.some((p) => p.test(lastUser)) || lastUser.length > 400;
  const isPrivileged = ["owner", "operations", "finance", "procurement"].includes(req.actorRole);

  if (isComplex || isPrivileged) {
    return {
      model: cfg.modelSmart,
      reason: isComplex ? "complex_or_sensitive" : "privileged_role",
      maxTokens: cfg.maxTokens,
      temperature: 0.1,
    };
  }

  return {
    model: cfg.modelFast,
    reason: "simple_customer_flow",
    maxTokens: Math.min(cfg.maxTokens, 500),
    temperature: cfg.temperature,
  };
}
