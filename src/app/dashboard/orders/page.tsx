"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatINR, formatKg } from "@/lib/utils";
import { getClient } from "@/components/auth/session-provider";

export default function OrdersPage() {
  const [orders, setOrders] = useState<Array<{ id: string; family_id: string; status: string; total_paise: number; payment_status: string; delivery_status: string; created_at: string }>>([]);
  const [loading, setLoading] = useState(true);
  const supabase = getClient();

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    (async () => {
      const { data, error } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
      if (!error) setOrders(data || []);
      setLoading(false);
    })().catch(() => setLoading(false));
  }, [supabase]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Orders</h1>
          <p className="text-[#5A554B]">Household orders — draft, quoted, confirmed, consolidated, delivered</p>
        </div>
        <Button onClick={() => {}}>Create order</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Order list</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-[#5A554B]">Loading...</div>
          ) : orders.length === 0 ? (
            <div className="text-[#5A554B] text-sm">No orders yet. Orders come in via WhatsApp ("menu" → Order) or are created by staff in the dashboard.</div>
          ) : (
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="text-left text-[#5A554B] border-b border-[#C8C6BE]">
                  <th className="pb-3">Order ID</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3">Total</th>
                  <th className="pb-3">Payment</th>
                  <th className="pb-3">Delivery</th>
                  <th className="pb-3">Date</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-b border-[#E7E5DB]">
                    <td className="py-3 font-medium text-[#18251D]">{o.id.slice(0, 8)}</td>
                    <td className="py-3"><span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-[#FAF9F5] text-[#23613D]">{o.status}</span></td>
                    <td className="py-3 font-medium">{formatINR(o.total_paise)}</td>
                    <td className="py-3 text-[#5A554B]">{o.payment_status}</td>
                    <td className="py-3 text-[#5A554B]">{o.delivery_status}</td>
                    <td className="py-3 text-[#5A554B]">{new Date(o.created_at).toLocaleDateString("en-IN")}</td>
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
