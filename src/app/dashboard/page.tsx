"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getClient } from "@/components/auth/session-provider";

type Stat = { label: string; value: string; delta?: string; trend?: "up" | "down" | "neutral" };

export default function DashboardOverview() {
  const [stats, setStats] = useState<Stat[]>([
    { label: "Active families", value: "0", delta: "0 this week" },
    { label: "Requirements collected", value: "0 kg", delta: "Collecting" },
    { label: "Confirmed orders", value: "0", delta: "0 COD / 0 prepaid" },
    { label: "Batch status", value: "Collecting", delta: "Cutoff Tue 21:00 IST" },
    { label: "Expected contribution", value: "₹0", delta: "Est. before costs" },
    { label: "Deliveries pending", value: "0", delta: "This cycle" },
  ]);
  const [loading, setLoading] = useState(true);
  const supabase = getClient();

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    (async () => {
      const [{ count: families }, { count: orders }, { data: batches }] = await Promise.all([
        (supabase as any).from("families").select("id", { count: "exact", head: true }),
        (supabase as any).from("orders").select("id", { count: "exact", head: true }).eq("status", "confirmed"),
        (supabase as any).from("batches").select("status").eq("status", "collecting").maybeSingle(),
      ]);
      setStats([
        { label: "Active families", value: String(families ?? 0), delta: "Registered" },
        { label: "Confirmed orders", value: String(orders ?? 0), delta: "This cycle" },
        { label: "Requirements collected", value: "0 kg", delta: "Awaiting quota" },
        { label: "Batch status", value: (batches as any)?.status || "Collecting", delta: "Weekly cycle" },
        { label: "Expected contribution", value: "₹0", delta: "Est. before costs" },
        { label: "Deliveries pending", value: "0", delta: "This cycle" },
      ]);
      setLoading(false);
    })().catch(() => setLoading(false));
  }, [supabase]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Overview</h1>
          <p className="text-[#5A554B]">Weekly procurement cycle — Mumbai pilot</p>
        </div>
        <Button variant="default">
          <a href="/dashboard/batches">Manage batches</a>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
        {stats.map((stat, i) => (
          <Card key={i}>
            <CardHeader>
              <CardTitle className="text-sm font-medium">{stat.label}</CardTitle>
              {stat.delta && <CardDescription className="text-xs">{stat.delta}</CardDescription>}
            </CardHeader>
            <CardContent className="pt-0">
              <div className="text-2xl font-bold">{loading ? "–" : stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-12">
        <Card className="md:col-span-8 lg:col-span-9">
          <CardHeader>
            <CardTitle>Recent orders</CardTitle>
            <CardDescription>Orders placed via WhatsApp and dashboard</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-[#5A554B] text-sm">No orders yet. Families can register and order via WhatsApp (send "menu" to your WhatsApp number) or staff can create orders in the dashboard.</div>
          </CardContent>
        </Card>

        <Card className="md:col-span-4 lg:col-span-3">
          <CardHeader>
            <CardTitle>Quick actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button className="w-full text-left" onClick={() => {}}>
              📱 Send WhatsApp reminder
            </Button>
            <Button variant="outline" className="w-full text-left" onClick={() => {}}>
              📊 Export batch summary
            </Button>
            <Button variant="outline" className="w-full text-left" onClick={() => {}}>
              ✅ Confirm deliveries
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
