"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/utils";
import { getClient } from "@/components/auth/session-provider";

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Array<{ id: string; order_id: string | null; amount_paise: number; method: string; status: string; provider_ref: string | null; created_at: string }>>([]);
  const [loading, setLoading] = useState(true);
  const supabase = getClient();

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    (async () => {
      const { data, error } = await supabase.from("payments").select("*").order("created_at", { ascending: false });
      if (!error) setPayments(data || []);
      setLoading(false);
    })().catch(() => setLoading(false));
  }, [supabase]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Payments</h1>
          <p className="text-[#5A554B]">COD, UPI and Cashfree payments — COD eligible first order, prepaid for repeats</p>
        </div>
        <Button onClick={() => {}}>Record payment</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Payment list</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-[#5A554B]">Loading...</div>
          ) : payments.length === 0 ? (
            <div className="text-[#5A554B] text-sm">No payments recorded yet. First delivery per family is COD/UPI on delivery; repeats require verified prepaid payment by Friday cutoff.</div>
          ) : (
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="text-left text-[#5A554B] border-b border-[#C8C6BE]">
                  <th className="pb-3">Order</th>
                  <th className="pb-3">Amount</th>
                  <th className="pb-3">Method</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3">Provider ref</th>
                  <th className="pb-3">Date</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id} className="border-b border-[#E7E5DB]">
                    <td className="py-3 font-medium">{p.order_id ? p.order_id.slice(0, 8) : "—"}</td>
                    <td className="py-3 font-medium">{formatINR(p.amount_paise)}</td>
                    <td className="py-3 text-[#5A554B]">{p.method}</td>
                    <td className="py-3"><span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-[#FAF9F5] text-[#23613D]">{p.status}</span></td>
                    <td className="py-3 text-[#5A554B] text-xs">{p.provider_ref || "—"}</td>
                    <td className="py-3 text-[#5A554B]">{new Date(p.created_at).toLocaleDateString("en-IN")}</td>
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
