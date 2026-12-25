"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatPhone } from "@/lib/utils";
import { getClient } from "@/components/auth/session-provider";

export default function ConversationsPage() {
  const [messages, setMessages] = useState<Array<{ id: string; body: string; message_type: string; direction: string; created_at: string; whatsapp_message_id: string | null }>>([]);
  const [loading, setLoading] = useState(true);
  const supabase = getClient();

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    (async () => {
      const { data, error } = await supabase.from("inbox_events").select("*").order("created_at", { ascending: false }).limit(50);
      if (!error) setMessages(data || []);
      setLoading(false);
    })().catch(() => setLoading(false));
  }, [supabase]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Conversations</h1>
          <p className="text-[#5A554B]">WhatsApp inbox — incoming messages from households</p>
        </div>
        <Button onClick={() => {}}>Send broadcast</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Inbox</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-[#5A554B]">Loading...</div>
          ) : messages.length === 0 ? (
            <div className="text-[#5A554B] text-sm">No messages yet. Households reach you on WhatsApp — incoming messages appear here.</div>
          ) : (
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="text-left text-[#5A554B] border-b border-[#C8C6BE]">
                  <th className="pb-3">From</th>
                  <th className="pb-3">Message</th>
                  <th className="pb-3">Type</th>
                  <th className="pb-3">Direction</th>
                  <th className="pb-3">Time</th>
                </tr>
              </thead>
              <tbody>
                {messages.map((m) => (
                  <tr key={m.id} className="border-b border-[#E7E5DB]">
                    <td className="py-3 font-medium">{formatPhone(m.whatsapp_message_id || "")}</td>
                    <td className="py-3 text-[#5A554B] line-clamp-1">{m.body}</td>
                    <td className="py-3 text-[#5A554B] text-xs">{m.message_type}</td>
                    <td className="py-3"><span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-[#FAF9F5] text-[#23613D]">{m.direction}</span></td>
                    <td className="py-3 text-[#5A554B] text-xs">{new Date(m.created_at).toLocaleString("en-IN", { hour: "2-digit", minute: "2-digit" })}</td>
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
