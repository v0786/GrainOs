import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseClient } from "@/lib/supabase";

export const runtime = "nodejs";

const orderItemSchema = z.object({
  variety_id: z.string(),
  weight_grams: z.number().positive(),
  rate_paise_per_kg: z.number().nonnegative(),
});

const createOrderSchema = z.object({
  family_id: z.string(),
  quote_id: z.string().optional(),
  items: z.array(orderItemSchema).min(1),
});

export async function GET(request: Request) {
  const supabase = createSupabaseClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const orgId = session.user.user_metadata?.org_id as string | undefined;
  const { searchParams } = new URL(request.url);
  const familyId = searchParams.get("family_id");
  const status = searchParams.get("status");

  let query = (supabase as any).from("orders").select("*, order_items(*)").eq("org_id", orgId);
  if (familyId) query = query.eq("family_id", familyId);
  if (status) query = query.eq("status", status);

  const { data, error } = await query.order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ orders: data });
}

export async function POST(request: Request) {
  const supabase = createSupabaseClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const orgId = session.user.user_metadata?.org_id as string | undefined;
  const json = await request.json();
  const parsed = createOrderSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const { family_id, quote_id, items } = parsed.data;

  // Verify family belongs to org
  const { data: family } = await (supabase as any).from("families").select("id, org_id").eq("id", family_id).maybeSingle();
  if (!family || family.org_id !== orgId) {
    return NextResponse.json({ error: "Family not found" }, { status: 404 });
  }

  const totalPaise = items.reduce((sum, item) => sum + item.weight_grams * item.rate_paise_per_kg / 1000, 0);

  const { data: order, error } = await (supabase as any)
    .from("orders")
    .insert({
      org_id: orgId,
      family_id,
      quote_id,
      status: "draft",
      total_paise: Math.round(totalPaise),
      payment_status: "unpaid",
      delivery_status: "pending",
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const orderItems = items.map((item) => ({
    order_id: order.id,
    variety_id: item.variety_id,
    weight_grams: item.weight_grams,
    rate_paise_per_kg: item.rate_paise_per_kg,
    line_total_paise: Math.round(item.weight_grams * item.rate_paise_per_kg / 1000),
  }));

  const { error: itemsError } = await (supabase as any).from("order_items").insert(orderItems);
  if (itemsError) {
    await (supabase as any).from("orders").delete().eq("id", order.id);
    return NextResponse.json({ error: itemsError.message }, { status: 500 });
  }

  // Audit event
  await (supabase as any).from("audit_events").insert({
    org_id: orgId,
    actor_id: session.user.id,
    action: "order.created",
    target_type: "order",
    target_id: order.id,
    metadata: JSON.stringify({ total_paise: order.total_paise, item_count: items.length }),
  });

  return NextResponse.json({ order }, { status: 201 });
}
