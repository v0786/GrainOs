"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/input";
import { formatINR } from "@/lib/utils";
import { getClient } from "@/components/auth/session-provider";

export default function RatesPage() {
  const [rates, setRates] = useState<Array<{ id: string; variety_id: string; base_rate_paise_per_kg: number; effective_from: string; effective_to: string | null }>>([]);
  const [loading, setLoading] = useState(true);
  const supabase = getClient();

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    (async () => {
      const { data, error } = await supabase.from("procurement_rates").select("*").order("effective_from", { ascending: false });
      if (!error) setRates(data || []);
      setLoading(false);
    })().catch(() => setLoading(false));
  }, [supabase]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Daily rates</h1>
          <p className="text-[#5A554B]">Procurement rates per kg by variety — base rate + ₹5/kg markup + ₹100 delivery</p>
        </div>
        <Button onClick={() => {}}>Publish rate</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Rate card</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-[#5A554B]">Loading...</div>
          ) : rates.length === 0 ? (
            <div className="text-[#5A554B] text-sm">No rates published yet. Add daily procurement rates here; they feed WhatsApp quotes and customer pricing.</div>
          ) : (
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="text-left text-[#5A554B] border-b border-[#C8C6BE]">
                  <th className="pb-3">Variety</th>
                  <th className="pb-3">Base rate /kg</th>
                  <th className="pb-3">Customer price /kg (+₹5)</th>
                  <th className="pb-3">Effective from</th>
                  <th className="pb-3">Effective to</th>
                </tr>
              </thead>
              <tbody>
                {rates.map((r) => {
                  const base = r.base_rate_paise_per_kg / 100;
                  const customer = base + 5;
                  return (
                    <tr key={r.id} className="border-b border-[#E7E5DB]">
                      <td className="py-3 font-medium">{r.variety_id.slice(0, 8)}</td>
                      <td className="py-3 font-medium">₹{base.toFixed(2)}</td>
                      <td className="py-3 font-medium text-[#23613D]">₹{customer.toFixed(2)}</td>
                      <td className="py-3 text-[#5A554B] text-xs">{new Date(r.effective_from).toLocaleDateString("en-IN")}</td>
                      <td className="py-3 text-[#5A554B] text-xs">{r.effective_to ? new Date(r.effective_to).toLocaleDateString("en-IN") : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
