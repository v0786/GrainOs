"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatKg } from "@/lib/utils";
import { getClient } from "@/components/auth/session-provider";

export default function BatchesPage() {
  const [batches, setBatches] = useState<Array<{ id: string; week_start: string; status: string; total_kg: number; cutoff_at: string; locked_at: string | null }>>([]);
  const [loading, setLoading] = useState(true);
  const supabase = getClient();

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    (async () => {
      const { data, error } = await supabase.from("batches").select("*").order("week_start", { ascending: false });
      if (!error) setBatches(data || []);
      setLoading(false);
    })().catch(() => setLoading(false));
  }, [supabase]);

  async function createBatch() {
    if (!supabase) return;
    const weekStart = prompt("Week start date (YYYY-MM-DD)");
    const cutoff = prompt("Cutoff datetime (YYYY-MM-DDTHH:mm, IST)");
    if (!weekStart || !cutoff) return;
    const { data: { session } } = await supabase.auth.getSession();
    const orgId = session?.user?.user_metadata?.org_id as string | undefined;
    await (supabase as any).from("batches").insert({ org_id: orgId, week_start: weekStart, status: "collecting", total_kg: 0, cutoff_at: cutoff });
    // refresh
    const { data } = await (supabase as any).from("batches").select("*").order("week_start", { ascending: false });
    setBatches(data || []);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Weekly batches</h1>
          <p className="text-[#5A554B]">Collecting → Threshold met → Quoting → Confirming → Locked → Vendor ordered → Shipped → Delivered</p>
        </div>
        <Button onClick={createBatch}>New batch</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Batch list</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-[#5A554B]">Loading...</div>
          ) : batches.length === 0 ? (
            <div className="text-[#5A554B] text-sm">No batches yet. Create a batch to start the weekly collection cycle.</div>
          ) : (
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="text-left text-[#5A554B] border-b border-[#C8C6BE]">
                  <th className="pb-3">Week start</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3">Total kg</th>
                  <th className="pb-3">Cutoff (IST)</th>
                  <th className="pb-3">Locked</th>
                </tr>
              </thead>
              <tbody>
                {batches.map((b) => (
                  <tr key={b.id} className="border-b border-[#E7E5DB]">
                    <td className="py-3 font-medium">{new Date(b.week_start).toLocaleDateString("en-IN")}</td>
                    <td className="py-3"><span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-[#FAF9F5] text-[#23613D]">{b.status}</span></td>
                    <td className="py-3 font-medium">{formatKg(b.total_kg)}</td>
                    <td className="py-3 text-[#5A554B] text-xs">{new Date(b.cutoff_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</td>
                    <td className="py-3 text-[#5A554B]">{b.locked_at ? new Date(b.locked_at).toLocaleString("en-IN") : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
