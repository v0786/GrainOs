import crypto from "crypto";

export function verifyMetaSignature(
  rawBody: string | Buffer,
  signature: string | null | undefined,
  appSecret: string | undefined
): boolean {
  if (!signature || !appSecret) return false;

  const expected = crypto
    .createHmac("sha256", appSecret)
    .update(rawBody)
    .digest("hex");

  const provided = signature.startsWith("sha256=") ? signature.slice(7) : signature;

  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(provided));
}

export function verifyCashfreeSignature(
  rawBody: string | Buffer,
  signature: string | null | undefined,
  secretKey: string | undefined
): boolean {
  if (!signature || !secretKey) return false;

  const expected = crypto.createHmac("sha256", secretKey).update(rawBody).digest("hex");
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}

export function generateIdempotencyKey(eventId: string, attempt: number): string {
  return crypto.createHash("sha256").update(`${eventId}:${attempt}`).digest("hex");
}
