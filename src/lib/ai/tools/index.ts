import { ToolDefinition, AIRequest } from "../types";
import { assertPermission, toolPermission } from "../access-control";
import { createSupabaseClient } from "@/lib/supabase";
import { whatsApp } from "@/lib/whatsapp";

export const TOOL_DEFINITIONS: ToolDefinition[] = [
  {
    name: "get_catalogue",
    description: "List active grain categories, varieties and pack sizes.",
    parameters: { type: "object", properties: { orgId: { type: "string" } }, required: ["orgId"] },
  },
  {
    name: "get_daily_rates",
    description: "Get current approved procurement rates for varieties (paise/kg).",
    parameters: { type: "object", properties: { orgId: { type: "string" }, varietyId: { type: "string" } }, required: ["orgId"] },
  },
  {
    name: "lookup_contact",
    description: "Look up a contact and family by phone (E.164 digits without +).",
    parameters: { type: "object", properties: { phone: { type: "string" } }, required: ["phone"] },
  },
  {
    name: "get_my_orders",
    description: "Get recent orders for a family.",
    parameters: { type: "object", properties: { familyId: { type: "string" }, limit: { type: "number" } }, required: ["familyId"] },
  },
  {
    name: "get_batch_status",
    description: "Get current weekly batch status for an org.",
    parameters: { type: "object", properties: { orgId: { type: "string" } }, required: ["orgId"] },
  },
  {
    name: "create_order_draft",
    description: "Create a draft order for a family with items. Use only after explicit user confirmation of items.",
    parameters: {
      type: "object",
      properties: {
        orgId: { type: "string" },
        familyId: { type: "string" },
        items: { type: "array", items: { type: "object", properties: { variety_id: { type: "string" }, weight_grams: { type: "number" }, rate_paise_per_kg: { type: "number" } }, required: ["variety_id", "weight_grams", "rate_paise_per_kg"] } },
      },
      required: ["orgId", "familyId", "items"],
    },
  },
  {
    name: "send_whatsapp_text",
    description: "Send a WhatsApp text message. Use only for transactional/consented replies.",
    parameters: { type: "object", properties: { to: { type: "string" }, body: { type: "string" } }, required: ["to", "body"] },
  },
];

export async function executeTool(name: string, args: Record<string, unknown>, req: AIRequest): Promise<string> {
  assertPermission(req.actorRole, toolPermission(name));
  const supabase = createSupabaseClient();

  switch (name) {
    case "get_catalogue": {
      const orgId = String(args.orgId || req.orgId);
      const { data, error } = await (supabase as any)
        .from("grain_categories")
        .select("id,name,description,varieties(id,name,grade,origin,packs(id,weight_grams,unit,is_active))")
        .eq("org_id", orgId);
      if (error) return JSON.stringify({ error: error.message });
      return JSON.stringify({ categories: data || [] });
    }
    case "get_daily_rates": {
      const orgId = String(args.orgId || req.orgId);
      let q = (supabase as any).from("procurement_rates").select("id,variety_id,base_rate_paise_per_kg,effective_from,effective_to,approved_by").eq("org_id", orgId).is("effective_to", null).order("effective_from", { ascending: false });
      if (args.varietyId) q = q.eq("variety_id", String(args.varietyId));
      const { data, error } = await q;
      if (error) return JSON.stringify({ error: error.message });
      return JSON.stringify({ rates: data || [] });
    }
    case "lookup_contact": {
      const phone = String(args.phone || "").replace(/\D/g, "");
      const { data, error } = await (supabase as any)
        .from("contacts")
        .select("id,phone_e164,name,is_primary,family_id,families(id,name,society_id,building_id,flat_id)")
        .eq("phone_e164", phone)
        .maybeSingle();
      if (error) return JSON.stringify({ error: error.message });
      return JSON.stringify({ contact: data || null });
    }
    case "get_my_orders": {
      const familyId = String(args.familyId || "");
      const limit = Math.min(Number(args.limit || 10), 20);
      const { data, error } = await (supabase as any)
        .from("orders")
        .select("id,status,total_paise,payment_status,delivery_status,created_at,order_items(variety_id,weight_grams,rate_paise_per_kg,line_total_paise)")
        .eq("family_id", familyId)
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) return JSON.stringify({ error: error.message });
      return JSON.stringify({ orders: data || [] });
    }
    case "get_batch_status": {
      const orgId = String(args.orgId || req.orgId);
      const { data, error } = await (supabase as any)
        .from("batches")
        .select("id,week_start,status,total_kg,cutoff_at,locked_at")
        .eq("org_id", orgId)
        .order("week_start", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) return JSON.stringify({ error: error.message });
      return JSON.stringify({ batch: data || null });
    }
    case "create_order_draft": {
      // Safety: only allow for own family (customer) or staff roles
      const orgId = String(args.orgId || req.orgId);
      const familyId = String(args.familyId || "");
      const items = Array.isArray(args.items) ? args.items as any[] : [];
      if (!familyId || items.length === 0) return JSON.stringify({ error: "familyId and items required" });
      if (req.actorRole === "customer" && req.familyId && req.familyId !== familyId) {
        return JSON.stringify({ error: "Cannot create order for another family" });
      }
      const totalPaise = items.reduce((sum, it) => sum + Math.round((Number(it.weight_grams) * Number(it.rate_paise_per_kg)) / 1000), 0);
      const { data: order, error } = await (supabase as any).from("orders").insert({
        org_id: orgId, family_id: familyId, status: "draft", total_paise: totalPaise, payment_status: "unpaid", delivery_status: "pending",
      }).select().single();
      if (error) return JSON.stringify({ error: error.message });
      const rows = items.map((it) => ({
        order_id: order.id,
        variety_id: it.variety_id,
        weight_grams: it.weight_grams,
        rate_paise_per_kg: it.rate_paise_per_kg,
        line_total_paise: Math.round((Number(it.weight_grams) * Number(it.rate_paise_per_kg)) / 1000),
      }));
      const { error: ie } = await (supabase as any).from("order_items").insert(rows);
      if (ie) return JSON.stringify({ error: ie.message, order_id: order.id });
      return JSON.stringify({ order_id: order.id, status: "draft", total_paise: totalPaise });
    }
    case "send_whatsapp_text": {
      // Only system/owner/ops/support can send arbitrary; customers cannot trigger this tool
      if (req.actorRole === "customer") return JSON.stringify({ error: "Not allowed" });
      const to = String(args.to || "").replace(/\D/g, "");
      const body = String(args.body || "");
      const result = await whatsApp.sendText(to, body);
      return JSON.stringify(result);
    }
    default:
      return JSON.stringify({ error: `Unknown tool: ${name}` });
  }
}
