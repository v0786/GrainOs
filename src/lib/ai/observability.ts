import crypto from "crypto";
import { redactForLog } from "./guardrails";

export interface TraceEvent {
  traceId: string;
  at: string;
  layer: "system" | "rag" | "tool" | "access" | "guardrail" | "cache" | "router" | "model" | "api";
  name: string;
  ok: boolean;
  durationMs?: number;
  meta?: Record<string, unknown>;
  error?: string;
}

export function createTraceId(): string {
  return crypto.randomUUID ? crypto.randomUUID() : crypto.randomBytes(16).toString("hex");
}

export function nowMs(): number {
  return Date.now();
}

export function logEvent(event: TraceEvent): void {
  const safeMeta = event.meta
    ? JSON.parse(redactForLog(JSON.stringify(event.meta)))
    : undefined;
  const line = {
    ...event,
    meta: safeMeta,
    error: event.error ? redactForLog(event.error) : undefined,
  };
  // Structured log for Vercel/Supabase logs; can be swapped to DB sink later.
  console.log(JSON.stringify({ type: "grainos.ai.trace", ...line }));
}

export async function withTiming<T>(
  traceId: string,
  layer: TraceEvent["layer"],
  name: string,
  fn: () => Promise<T>,
  meta?: Record<string, unknown>
): Promise<T> {
  const start = nowMs();
  try {
    const result = await fn();
    logEvent({ traceId, at: new Date().toISOString(), layer, name, ok: true, durationMs: nowMs() - start, meta });
    return result;
  } catch (err) {
    logEvent({
      traceId,
      at: new Date().toISOString(),
      layer,
      name,
      ok: false,
      durationMs: nowMs() - start,
      meta,
      error: err instanceof Error ? err.message : String(err),
    });
    throw err;
  }
}
