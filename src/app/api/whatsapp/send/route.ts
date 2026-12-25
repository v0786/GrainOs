import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseClient } from "@/lib/supabase";
import { whatsApp } from "@/lib/whatsapp";

export const runtime = "nodejs";

const sendSchema = z.object({
  to: z.string().min(1),
  type: z.enum(["text", "template", "interactive"]),
  text: z.object({ body: z.string() }).optional(),
  template: z.any().optional(),
  interactive: z.any().optional(),
});

export async function POST(request: Request) {
  const supabase = createSupabaseClient();

  // Get org from auth (simplified - in production use session)
  const { data: { session } } = await supabase.auth.getSession();
  const orgId = session?.user?.user_metadata?.org_id;
  if (!orgId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const json = await request.json();
  const parsed = sendSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const { to, type, text, template, interactive } = parsed.data;

  // Record outbound job
  const { data: job, error: jobError } = await (supabase as any).from("outbox_jobs").insert({
    org_id: orgId,
    to_phone: to,
    body: text?.body || JSON.stringify(template || interactive || {}),
    status: "pending",
    attempts: 0,
  }).select().single();

  if (jobError) {
    return NextResponse.json({ error: "Failed to create outbound job" }, { status: 500 });
  }

  // Send via WhatsApp
  const result = await whatsApp.sendMessage({ to, type, text, template, interactive });

  // Update job status
  await (supabase as any).from("outbox_jobs").update({
    status: result.success ? "sent" : "failed",
    attempts: 1,
    error: result.error,
    next_attempt: result.success ? null : new Date(Date.now() + 5 * 60 * 1000).toISOString(),
  }).eq("id", job.id);

  if (!result.success) {
    return NextResponse.json({ error: result.error, raw: result.raw }, { status: 502 });
  }

  return NextResponse.json({ success: true, messageId: result.messageId, jobId: job.id });
}
