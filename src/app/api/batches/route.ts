import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseClient } from "@/lib/supabase";

export const runtime = "nodejs";

const createBatchSchema = z.object({
  week_start: z.string(),
  cutoff_at: z.string(),
});

export async function GET(request: Request) {
  const supabase = createSupabaseClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const orgId = session.user.user_metadata?.org_id as string | undefined;
  const { data, error } = await (supabase as any)
    .from("batches")
    .select("*, orders(count)")
    .eq("org_id", orgId)
    .order("week_start", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ batches: data });
}

export async function POST(request: Request) {
  const supabase = createSupabaseClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const orgId = session.user.user_metadata?.org_id as string | undefined;
  const json = await request.json();
  const parsed = createBatchSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const { week_start, cutoff_at } = parsed.data;

  const { data: batch, error } = await (supabase as any)
    .from("batches")
    .insert({
      org_id: orgId,
      week_start,
      status: "collecting",
      total_kg: 0,
      cutoff_at,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ batch }, { status: 201 });
}

export async function PATCH(request: Request) {
  const supabase = createSupabaseClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const orgId = session.user.user_metadata?.org_id as string | undefined;
  const json = await request.json();
  const { batch_id, status, total_kg } = json;

  const { data, error } = await (supabase as any)
    .from("batches")
    .update({ status, total_kg, ...(status === "approved_locked" ? { locked_at: new Date().toISOString() } : {}) })
    .eq("id", batch_id)
    .eq("org_id", orgId)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ batch: data });
}
