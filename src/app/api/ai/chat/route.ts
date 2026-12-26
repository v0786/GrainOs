import { NextResponse } from "next/server";
import { z } from "zod";
import { runAgent } from "@/lib/ai";
import { createSupabaseClient } from "@/lib/supabase";

export const runtime = "nodejs";

const bodySchema = z.object({
  messages: z.array(z.object({
    role: z.enum(["system", "user", "assistant", "tool"]),
    content: z.string(),
    name: z.string().optional(),
    tool_call_id: z.string().optional(),
  })).min(1),
  channel: z.enum(["whatsapp", "dashboard", "api"]).default("dashboard"),
  familyId: z.string().optional(),
  contactPhone: z.string().optional(),
});

export async function POST(request: Request) {
  const supabase = createSupabaseClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orgId = (session.user.user_metadata?.org_id as string | undefined) || "";
  const role = (session.user.user_metadata?.role as any) || "operations";

  const json = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const result = await runAgent({
      orgId,
      actorId: session.user.id,
      actorRole: role,
      channel: parsed.data.channel,
      familyId: parsed.data.familyId,
      contactPhone: parsed.data.contactPhone,
      messages: parsed.data.messages,
    });
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "AI error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
