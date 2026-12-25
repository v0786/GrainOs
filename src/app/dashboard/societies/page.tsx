"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/input";
import { getClient } from "@/components/auth/session-provider";

export default function SocietiesPage() {
  const [societies, setSocieties] = useState<Array<{ id: string; name: string; address: string | null; pincode: string | null; secretary_contact: string | null }>>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const supabase = getClient();

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    (async () => {
      const { data, error } = await supabase.from("societies").select("*").order("created_at", { ascending: false });
      if (!error) setSocieties(data || []);
      setLoading(false);
    })().catch(() => setLoading(false));
  }, [supabase]);

  async function addSociety(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !newName.trim()) return;
    const { error } = await (supabase as any).from("societies").insert({ name: newName.trim() });
    if (!error) {
      setNewName("");
      const { data } = await (supabase as any).from("societies").select("*").order("created_at", { ascending: false });
      setSocieties(data || []);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Societies</h1>
          <p className="text-[#5A554B]">Registered residential societies</p>
        </div>
        <Button onClick={() => {}}>Add society</Button>
      </div>

      <form onSubmit={addSociety} className="flex flex-col sm:flex-row gap-3 max-w-md">
        <Label htmlFor="society-name">Society name</Label>
        <Input id="society-name" placeholder="e.g. Green Valley CHS" value={newName} onChange={(e) => setNewName(e.target.value)} className="flex-1" />
        <Button type="submit" disabled={!newName.trim() || loading}>Create</Button>
      </form>

      <Card>
        <CardHeader>
          <CardTitle>Society list</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-[#5A554B]">Loading...</div>
          ) : societies.length === 0 ? (
            <div className="text-[#5A554B] text-sm">No societies registered yet.</div>
          ) : (
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="text-left text-[#5A554B] border-b border-[#C8C6BE]">
                  <th className="pb-3">Name</th>
                  <th className="pb-3">Address</th>
                  <th className="pb-3">PIN</th>
                  <th className="pb-3">Secretary contact</th>
                </tr>
              </thead>
              <tbody>
                {societies.map((s) => (
                  <tr key={s.id} className="border-b border-[#E7E5DB]">
                    <td className="py-3 font-medium">{s.name}</td>
                    <td className="py-3 text-[#5A554B]">{s.address || "—"}</td>
                    <td className="py-3 text-[#5A554B]">{s.pincode || "—"}</td>
                    <td className="py-3 text-[#5A554B]">{s.secretary_contact || "—"}</td>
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
