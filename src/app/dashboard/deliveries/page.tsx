"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatKg } from "@/lib/utils";
import { getClient } from "@/components/auth/session-provider";

export default function DeliveriesPage() {
  const [deliveries, setDeliveries] = useState<Array<{ id: string; order_id: string; status: string; proof_url: string | null; delivered_at: string | null }>>([]);
  const [loading, setLoading] = useState(true);
  const supabase = getClient();

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    (async () => {
      const { data, error } = await supabase.from("deliveries").select("*").order("created_at", { ascending: false });
      if (!error) setDeliveries(data || []);
      setLoading(false);
    })().catch(() => setLoading(false));
  }, [supabase]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Deliveries</h1>
          <p className="text-[#5A554B]">Shipment tracking, proof of delivery, shortages and replacements</p>
        </div>
        <Button onClick={() => {}}>Schedule delivery</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Delivery list</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-[#5A554B]">Loading...</div>
          ) : deliveries.length === 0 ? (
            <div className="text-[#5A554B] text-sm">No deliveries yet. Once batches are locked and vendor POs issued, deliveries are scheduled Saturday–Sunday.</div>
          ) : (
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="text-left text-[#5A554B] border-b border-[#C8C6BE]">
                  <th className="pb-3">Order</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3">Delivered</th>
                  <th className="pb-3">Proof</th>
                </tr>
              </thead>
              <tbody>
                {deliveries.map((d) => (
                  <tr key={d.id} className="border-b border-[#E7E5DB]">
                    <td className="py-3 font-medium">{d.order_id.slice(0, 8)}</td>
                    <td className="py-3"><span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-[#FAF9F5] text-[#23613D]">{d.status}</span></td>
                    <td className="py-3 text-[#5A554B]">{d.delivered_at ? new Date(d.delivered_at).toLocaleDateString("en-IN") : "Pending"}</td>
                    <td className="py-3 text-[#5A554B]">{d.proof_url ? "✅ Uploaded" : "—"}</td>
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
