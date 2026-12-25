import { WHATSAPP_CONFIG } from "@/lib/supabase";

export interface WhatsAppMessagePayload {
  to: string; // E.164 without +, e.g. 917506543047
  type: "text" | "template" | "interactive";
  text?: { body: string };
  template?: {
    name: string;
    language: { code: string };
    components?: Array<{
      type: "header" | "body" | "button";
      parameters?: Array<{ type: "text" | "currency" | "image" | "document"; text?: string; parameter_name?: string }>;
    }>;
  };
  interactive?: {
    type: "list" | "button";
    body: { text: string };
    action: {
      button?: string;
      sections?: Array<{ title: string; rows: Array<{ id: string; title: string; description?: string }> }>;
    };
  };
}

export interface WhatsAppSendResult {
  success: boolean;
  messageId?: string;
  error?: string;
  raw?: unknown;
}

export class WhatsAppService {
  private accessToken: string | undefined;
  private phoneNumberId: string | undefined;

  constructor() {
    this.accessToken = WHATSAPP_CONFIG.accessToken;
    this.phoneNumberId = WHATSAPP_CONFIG.phoneNumberId;
  }

  isConfigured(): boolean {
    return Boolean(this.accessToken && this.phoneNumberId);
  }

  async sendMessage(payload: WhatsAppMessagePayload): Promise<WhatsAppSendResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        error: "WhatsApp is not configured. Set WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID.",
      };
    }

    const body: Record<string, unknown> = {
      messaging_product: "whatsapp",
      to: payload.to,
      type: payload.type,
    };

    if (payload.type === "text" && payload.text) {
      body.text = payload.text;
    }
    if (payload.type === "template" && payload.template) {
      body.template = payload.template;
    }
    if (payload.type === "interactive" && payload.interactive) {
      body.interactive = payload.interactive;
    }

    try {
      const res = await fetch(`${WHATSAPP_CONFIG.baseUrl}/${this.phoneNumberId}/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const raw = await res.json();

      if (!res.ok) {
        return {
          success: false,
          error: raw.error?.message || `HTTP ${res.status}`,
          raw,
        };
      }

      return {
        success: true,
        messageId: (raw.messages?.[0] as { id?: string })?.id,
        raw,
      };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "Unknown error",
      };
    }
  }

  async sendText(to: string, body: string): Promise<WhatsAppSendResult> {
    return this.sendMessage({ to, type: "text", text: { body } });
  }

  async sendTemplate(
    to: string,
    name: string,
    languageCode = "en",
    components?: Array<{
      type: "header" | "body" | "button";
      parameters?: Array<{ type: "text" | "currency" | "image" | "document"; text?: string; parameter_name?: string }>;
    }>
  ): Promise<WhatsAppSendResult> {
    return this.sendMessage({
      to,
      type: "template",
      template: { name, language: { code: languageCode }, components },
    });
  }

  async sendInteractiveList(
    to: string,
    bodyText: string,
    button: string,
    sections: Array<{ title: string; rows: Array<{ id: string; title: string; description?: string }> }>
  ): Promise<WhatsAppSendResult> {
    return this.sendMessage({
      to,
      type: "interactive",
      interactive: {
        type: "list",
        body: { text: bodyText },
        action: { button, sections },
      },
    });
  }
}

export const whatsApp = new WhatsAppService();
