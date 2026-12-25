"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/input";
import { getClient } from "@/components/auth/session-provider";

export default function FamiliesPage() {
  const [families, setFamilies] = useState<Array<{ id: string; name: string; dedupe_key: string; created_at: string }>>([]);
  const [loading, setLoading] = useState(true);
  const supabase = getClient();

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    (async () => {
      const { data, error } = await supabase.from("families").select("*").order("created_at", { ascending: false });
      if (!error) setFamilies(data || []);
      setLoading(false);
    })().catch(() => setLoading(false));
  }, [supabase]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Families</h1>
          <p className="text-[#5A554B]">Registered households with dedupe by society/building/flat</p>
        </div>
        <Button onClick={() => {}}>Add family</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Family list</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-[#5A554B]">Loading...</div>
          ) : families.length === 0 ? (
            <div className="text-[#5A554B] text-sm">No families registered yet. Households can register via WhatsApp ("menu") or staff can add them here.</div>
          ) : (
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="text-left text-[#5A554B] border-b border-[#C8C6BE]">
                  <th className="pb-3">Family name</th>
                  <th className="pb-3">Dedupe key (society/building/flat)</th>
                  <th className="pb-3">Registered</th>
                </tr>
              </thead>
              <tbody>
                {families.map((f) => (
                  <tr key={f.id} className="border-b border-[#E7E5DB]">
                    <td className="py-3 font-medium">{f.name}</td>
                    <td className="py-3 text-[#5A554B]">{f.dedupe_key}</td>
                    <td className="py-3 text-[#5A554B]">{new Date(f.created_at).toLocaleDateString("en-IN")}</td>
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
