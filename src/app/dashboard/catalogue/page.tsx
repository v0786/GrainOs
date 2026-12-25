"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatKg } from "@/lib/utils";
import { getClient } from "@/components/auth/session-provider";

export default function CataloguePage() {
  const [varieties, setVarieties] = useState<Array<{ id: string; name: string; grade: string | null; origin: string | null; is_active: boolean }>>([]);
  const [loading, setLoading] = useState(true);
  const supabase = getClient();

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    (async () => {
      const { data, error } = await supabase.from("varieties").select("*").order("name");
      if (!error) setVarieties(data || []);
      setLoading(false);
    })().catch(() => setLoading(false));
  }, [supabase]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Catalogue</h1>
          <p className="text-[#5A554b]">Grain varieties, grades, origin and 25/30 kg pack options</p>
        </div>
        <Button onClick={() => {}}>Add variety</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Varieties &amp; packs</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-[#5A554B]">Loading...</div>
          ) : varieties.length === 0 ? (
            <div className="text-[#5A554B] text-sm">No catalogue items yet. Add wheat, rice, jowar, bajra, nachni with grade, origin and 25/30kg pack options.</div>
          ) : (
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="text-left text-[#5A554B] border-b border-[#C8C6BE]">
                  <th className="pb-3">Variety</th>
                  <th className="pb-3">Grade</th>
                  <th className="pb-3">Origin</th>
                  <th className="pb-3">Pack</th>
                  <th className="pb-3">Active</th>
                </tr>
              </thead>
              <tbody>
                {varieties.map((v) => (
                  <tr key={v.id} className="border-b border-[#E7E5DB]">
                    <td className="py-3 font-medium">{v.name}</td>
                    <td className="py-3 text-[#5A554B]">{v.grade || "—"}</td>
                    <td className="py-3 text-[#5A554B]">{v.origin || "—"}</td>
                    <td className="py-3 text-[#5A554B]">25/30 kg</td>
                    <td className="py-3">{v.is_active ? "✅" : "❌"}</td>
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
