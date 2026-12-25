import { NextResponse } from "next/server";
import { verifyMetaSignature } from "@/lib/crypto";
import { WHATSAPP_CONFIG } from "@/lib/supabase";
import { createSupabaseClient } from "@/lib/supabase";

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

  if (!value) {
    return NextResponse.json({ received: true }, { status: 200 });
  }

  const messages = value["messages"] as Array<Record<string, unknown>> | undefined;
  const contacts = value["contacts"] as Array<Record<string, unknown>> | undefined;
  const statuses = value["statuses"] as Array<Record<string, unknown>> | undefined;
  const messagingProduct = value["messaging_product"] as string;
  const metadata = value["metadata"] as Record<string, unknown> | undefined;
  const phoneNumberId = metadata?.["phone_number_id"] as string | undefined;

  // Handle message status updates (delivery/read)
  if (statuses && statuses.length > 0) {
    for (const status of statuses) {
      const waMessageId = status["id"] as string | undefined;
      const statusText = status["status"] as string | undefined;
      const timestamp = status["timestamp"] as string | undefined;
      // TODO: persist delivery/read receipt to message_log / audit
      console.log("Message status:", waMessageId, statusText, timestamp);
    }
    return NextResponse.json({ received: true }, { status: 200 });
  }

  // Handle incoming messages
  if (messages && messages.length > 0) {
    const supabase = createSupabaseClient();

    for (const message of messages) {
      const from = message["from"] as string | undefined;
      const messageId = message["id"] as string | undefined;
      const timestamp = message["timestamp"] as string | undefined;
      const type = message["type"] as string | undefined;

      // Idempotency: skip if we already processed this message id
      if (messageId) {
        const existing = await (supabase as any)
          .from("inbox_events")
          .select("id")
          .eq("whatsapp_message_id", messageId)
          .maybeSingle();
        if (existing.data) continue;
      }

      let bodyText = "";
      if (type === "text") {
        bodyText = (message["text"] as { body?: string })?.body || "";
      } else if (type === "interactive") {
        const interactive = message["interactive"] as Record<string, unknown>;
        const listReply = interactive["list_reply"] as { id?: string; title?: string } | undefined;
        const buttonReply = interactive["button_reply"] as { id?: string; title?: string } | undefined;
        bodyText = listReply?.title || buttonReply?.title || listReply?.id || buttonReply?.id || "";
      }

      // Record inbound message
      await (supabase as any).from("inbox_events").insert({
        direction: "inbound",
        message_type: type || "unknown",
        body: bodyText,
        whatsapp_message_id: messageId,
      });

      // Route to handler based on message content
      await routeIncomingMessage(supabase, from, bodyText);
    }
  }

  return NextResponse.json({ received: true }, { status: 200 });
}

async function routeIncomingMessage(
  supabase: ReturnType<typeof createSupabaseClient>,
  from: string | undefined,
  body: string
) {
  if (!from) return;

  // Normalize phone to E.164 digits without +
  const normalized = from.replace(/\D/g, "");

  // Look up contact by phone
  const { data: contact } = await (supabase as any)
    .from("contacts")
    .select("*, families(*)")
    .eq("phone_e164", normalized)
    .maybeSingle();

  const lower = body.toLowerCase().trim();

  if (lower === "hi" || lower === "hello" || lower === "menu" || lower === "start") {
    await sendWelcomeMenu(supabase, normalized, contact);
    return;
  }

  if (lower === "register" || lower === "signup") {
    await sendRegistrationFlow(supabase, normalized, contact);
    return;
  }

  if (lower === "order" || lower === "orders") {
    await sendOrderMenu(supabase, normalized, contact);
    return;
  }

  if (lower === "track" || lower === "tracking") {
    await sendTrackingMenu(supabase, normalized, contact);
    return;
  }

  if (lower === "help" || lower === "support") {
    await sendSupportMessage(supabase, normalized, contact);
    return;
  }

  // Default: show main menu
  await sendWelcomeMenu(supabase, normalized, contact);
}

async function sendWelcomeMenu(supabase: ReturnType<typeof createSupabaseClient>, to: string, contact: any) {
  const name = contact?.name || "there";
  const isRegistered = Boolean(contact);

  const sections = [
    {
      title: "Main menu",
      rows: [
        { id: "register", title: "Register family", description: "Join your society" },
        { id: "rates", title: "Daily rates", description: "Wheat, rice, millets" },
        { id: "order", title: "Place order", description: "25/30 kg packs" },
        { id: "track", title: "Track delivery", description: "Order status" },
        { id: "support", title: "Human support", description: "Talk to staff" },
      ],
    },
  ];

  const body = `Namaste ${name}! 🌾\nWelcome to GrainOS. I can help you register, check daily rates, place orders and track deliveries.\n\n${isRegistered ? "Your family is already registered." : "Not registered yet? Tap 'Register family' to begin."}`;

  await fetch(`${WHATSAPP_CONFIG.baseUrl}/${WHATSAPP_CONFIG.phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${WHATSAPP_CONFIG.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "interactive",
      interactive: { type: "list", body: { text: body }, action: { button: "Menu", sections } },
    }),
  });
}

async function sendRegistrationFlow(supabase: ReturnType<typeof createSupabaseClient>, to: string, contact: any) {
  if (contact) {
    await fetch(`${WHATSAPP_CONFIG.baseUrl}/${WHATSAPP_CONFIG.phoneNumberId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${WHATSAPP_CONFIG.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { body: "You are already registered with GrainOS. Tap Menu to order or check rates." },
      }),
    });
    return;
  }

  await fetch(`${WHATSAPP_CONFIG.baseUrl}/${WHATSAPP_CONFIG.phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${WHATSAPP_CONFIG.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "text",
      text: { body: "To register, please provide:\n1. Society name\n2. Building / Wing\n3. Flat number\n4. Family name\n5. Your name and relationship\n\nReply with these details separated by commas." },
    }),
  });
}

async function sendOrderMenu(supabase: ReturnType<typeof createSupabaseClient>, to: string, contact: any) {
  if (!contact) {
    await fetch(`${WHATSAPP_CONFIG.baseUrl}/${WHATSAPP_CONFIG.phoneNumberId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${WHATSAPP_CONFIG.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { body: "Please register first to place an order. Reply 'register'." },
      }),
    });
    return;
  }

  const sections = [
    {
      title: "Order",
      rows: [
        { id: "order_wheat", title: "Wheat 25kg", description: "₹/kg" },
        { id: "order_rice", title: "Rice 25kg", description: "₹/kg" },
        { id: "order_millet", title: "Millets 25kg", description: "Jowar/Bajra/Nachni" },
        { id: "order_history", title: "Order history", description: "Past purchases" },
      ],
    },
  ];

  await fetch(`${WHATSAPP_CONFIG.baseUrl}/${WHATSAPP_CONFIG.phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${WHATSAPP_CONFIG.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "interactive",
      interactive: { type: "list", body: { text: "Select what to order:" }, action: { button: "Order", sections } },
    }),
  });
}

async function sendTrackingMenu(supabase: ReturnType<typeof createSupabaseClient>, to: string, contact: any) {
  if (!contact) {
    await fetch(`${WHATSAPP_CONFIG.baseUrl}/${WHATSAPP_CONFIG.phoneNumberId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${WHATSAPP_CONFIG.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { body: "Please register first to track deliveries. Reply 'register'." },
      }),
    });
    return;
  }

  await fetch(`${WHATSAPP_CONFIG.baseUrl}/${WHATSAPP_CONFIG.phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${WHATSAPP_CONFIG.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "text",
      text: { body: "Tracking: Your latest orders will appear here once dispatched. Contact support for delivery details." },
    }),
  });
}

async function sendSupportMessage(supabase: ReturnType<typeof createSupabaseClient>, to: string, contact: any) {
  await fetch(`${WHATSAPP_CONFIG.baseUrl}/${WHATSAPP_CONFIG.phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${WHATSAPP_CONFIG.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "text",
      text: { body: "Need help? Reply with your query and a GrainOS staff member will assist you shortly." },
    }),
  });
}
