import { NextResponse } from "next/server";
import { verifyMetaSignature } from "@/lib/crypto";
import { WHATSAPP_CONFIG } from "@/lib/supabase";
import { createAdminClient } from "@/lib/supabase/admin";
import { runAgent } from "@/lib/ai";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode && token) {
    if (mode === "subscribe" && token === WHATSAPP_CONFIG.verifyToken) {
      return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
    }
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({ error: "Bad request" }, { status: 400 });
}

export async function POST(request: Request) {
  const appSecret = WHATSAPP_CONFIG.appSecret;
  const rawBody = await request.text();
  const signature = request.headers.get("x-hub-signature-256");

  if (!verifyMetaSignature(rawBody, signature, appSecret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const entry = (body as { entry?: Array<Record<string, unknown>> }).entry?.[0];
  const changes = entry?.["changes"] as Array<Record<string, unknown>> | undefined;
  const change = changes?.[0];
  const value = change?.["value"] as Record<string, unknown> | undefined;
  if (!value) return NextResponse.json({ received: true }, { status: 200 });

  const messages = value["messages"] as Array<Record<string, unknown>> | undefined;
  const statuses = value["statuses"] as Array<Record<string, unknown>> | undefined;
  const metadata = value["metadata"] as Record<string, unknown> | undefined;
  const phoneNumberId = metadata?.["phone_number_id"] as string | undefined;

  // Status updates (delivery/read)
  if (statuses && statuses.length > 0) {
    for (const status of statuses) {
      console.log("Message status:", status["id"], status["status"], status["timestamp"]);
    }
    return NextResponse.json({ received: true }, { status: 200 });
  }

  if (messages && messages.length > 0) {
    const supabase = createAdminClient();

    for (const message of messages) {
      const from = (message["from"] as string | undefined) || "";
      const messageId = message["id"] as string | undefined;
      const type = (message["type"] as string | undefined) || "unknown";

      // Idempotency
      if (messageId) {
        const existing = await (supabase as any)
          .from("inbox_events")
          .select("id")
          .eq("whatsapp_message_id", messageId)
          .maybeSingle();
        if (existing?.data) continue;
      }

      let bodyText = "";
      if (type === "text") {
        bodyText = (message["text"] as { body?: string })?.body || "";
      } else if (type === "interactive") {
        const interactive = message["interactive"] as Record<string, unknown>;
        const listReply = interactive["list_reply"] as { id?: string; title?: string } | undefined;
        const buttonReply = interactive["button_reply"] as { id?: string; title?: string } | undefined;
        bodyText = listReply?.title || buttonReply?.title || listReply?.id || buttonReply?.id || "";
      } else {
        bodyText = `[${type} message]`;
      }

      const normalized = from.replace(/\D/g, "");
      const { data: contact } = await (supabase as any)
        .from("contacts")
        .select("id, org_id, family_id, name, phone_e164")
        .eq("phone_e164", normalized)
        .maybeSingle();

      const orgId = contact?.org_id || process.env.DEFAULT_ORG_ID || "";
      await (supabase as any).from("inbox_events").insert({
        org_id: orgId || null,
        contact_id: contact?.id || null,
        direction: "inbound",
        message_type: type,
        body: bodyText,
        whatsapp_message_id: messageId || null,
      });

      // Route through 8-layer AI agent (falls back to menu if AI not configured)
      const reply = await generateReply({ orgId, contact, normalized, bodyText });
      await sendWhatsAppText(normalized, reply);

      await (supabase as any).from("outbox_jobs").insert({
        org_id: orgId || null,
        contact_id: contact?.id || null,
        to_phone: normalized,
        body: reply,
        status: "sent",
        attempts: 1,
      });
    }
  }

  return NextResponse.json({ received: true }, { status: 200 });
}

async function generateReply(ctx: { orgId: string; contact: any; normalized: string; bodyText: string }): Promise<string> {
  const { orgId, contact, normalized, bodyText } = ctx;
  // If NVIDIA key is set, use the 8-layer agent
  if (process.env.NVIDIA_API_KEY && orgId) {
    try {
      const result = await runAgent({
        orgId,
        actorRole: "customer",
        channel: "whatsapp",
        contactPhone: normalized,
        familyId: contact?.family_id || undefined,
        messages: [{ role: "user", content: bodyText }],
      });
      return result.reply;
    } catch (err) {
      console.error("AI agent error, falling back to menu:", err);
    }
  }
  // Fallback deterministic menu
  return fallbackReply(contact, bodyText);
}

function fallbackReply(contact: any, body: string): string {
  const name = contact?.name || "there";
  const lower = body.toLowerCase().trim();
  if (lower.includes("register") || lower.includes("signup")) {
    if (contact) return "You are already registered with GrainOS. Reply 'rates', 'order', or 'track'.";
    return "To register, please share: Society name, Building/Wing, Flat number, Family name, Your name. (Reply in one message.)";
  }
  if (lower.includes("rate") || lower.includes("price")) {
    return "Daily rates: please check with GrainOS staff for today's approved rates (rates are confirmed before quoting). Reply 'order' to place a requirement.";
  }
  if (lower.includes("order")) {
    if (!contact) return "Please register first to place an order. Reply 'register'.";
    return "To place an order, reply with: grain (wheat/rice/jowar/bajra/nachni), quantity (25kg/30kg), and delivery society. We'll confirm the quote before locking.";
  }
  if (lower.includes("track")) {
    if (!contact) return "Please register first to track deliveries. Reply 'register'.";
    return "Tracking: your latest order status will be shared here. Reply 'support' to talk to staff.";
  }
  if (lower.includes("help") || lower.includes("support")) {
    return "Support: reply with your query and a GrainOS staff member will assist you shortly. You can also ask for 'rates', 'order', or 'track'.";
  }
  return `Namaste ${name}! 🌾 Welcome to GrainOS.\nReply with: register | rates | order | track | support`;
}

async function sendWhatsAppText(to: string, body: string) {
  if (!WHATSAPP_CONFIG.accessToken || !WHATSAPP_CONFIG.phoneNumberId) {
    console.log("[WhatsApp not configured] would send to", to, ":", body);
    return;
  }
  await fetch(`${WHATSAPP_CONFIG.baseUrl}/${WHATSAPP_CONFIG.phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${WHATSAPP_CONFIG.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body } }),
  }).catch((e) => console.error("WhatsApp send failed", e));
}


