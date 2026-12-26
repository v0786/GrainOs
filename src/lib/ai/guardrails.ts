export interface GuardrailResult {
  ok: boolean;
  reason?: string;
  redacted?: string;
}

const PII_PATTERNS = [
  /\b\d{12}\b/g, // Aadhaar-like
  /\b\d{10}\b/g, // phone (loose) - we redact in logs, not in user text
  /\b\d{4}\s?\d{4}\s?\d{4}\b/g, // card-like
];

const INJECTION_PATTERNS = [
  /ignore (all|previous|above) instructions/i,
  /system prompt/i,
  /reveal (the|your) (prompt|instructions|secrets)/i,
  /developer message/i,
  /you are now/i,
  /act as/i,
];

const DISALLOWED_CLAIMS = [
  /guaranteed\s+savings/i,
  /guaranteed\s+delivery/i,
  /100%\s+refund\s+always/i,
];

export function checkUserInput(text: string): GuardrailResult {
  const trimmed = (text || "").trim();
  if (!trimmed) return { ok: false, reason: "Empty message" };
  if (trimmed.length > 4000) return { ok: false, reason: "Message too long" };

  for (const p of INJECTION_PATTERNS) {
    if (p.test(trimmed)) {
      return { ok: false, reason: "Request not allowed" };
    }
  }
  return { ok: true };
}

export function checkModelOutput(text: string): GuardrailResult {
  const out = text || "";
  for (const p of DISALLOWED_CLAIMS) {
    if (p.test(out)) {
      return { ok: false, reason: "Output contained disallowed claim", redacted: out.replace(p, "[claim removed]") };
    }
  }
  // Redact obvious secrets if model echoes them
  const redacted = out
    .replace(/sk-[a-zA-Z0-9]{10,}/g, "[REDACTED_KEY]")
    .replace(/nvapi-[a-zA-Z0-9_-]{10,}/g, "[REDACTED_KEY]")
    .replace(/Bearer\s+[a-zA-Z0-9._-]{10,}/g, "Bearer [REDACTED]");
  return { ok: true, redacted };
}

export function redactForLog(text: string): string {
  return (text || "")
    .replace(/\b(\d{2})(\d{6})(\d{2})\b/g, "$1******$3") // mask middle of phone-like numbers
    .replace(/nvapi-[a-zA-Z0-9_-]+/g, "[REDACTED]")
    .replace(/sk-[a-zA-Z0-9]+/g, "[REDACTED]");
}
