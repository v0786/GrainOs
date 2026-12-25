"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function SettingsPage() {
  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold">Settings</h1>
      <p className="text-[#5A554B]">Organization settings, WhatsApp credentials, and notification preferences.</p>

      <Card>
        <CardHeader>
          <CardTitle>WhatsApp (Meta Cloud API)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="text-sm text-[#5A554B]">
            Configure WhatsApp access token, phone number ID, verify token and app secret in environment variables. Incoming webhook:
            <br />
            <code className="bg-[#FAF9F5] px-2 py-1 rounded">{process.env.NEXT_PUBLIC_APP_ORIGIN || "https://your-domain.vercel.app"}/api/whatsapp/webhook</code>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => {}}>Test webhook</Button>
            <Button variant="outline" onClick={() => {}}>Send test message</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Cashfree (payments)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="text-sm text-[#5A554B]">Sandbox mode first; production after owner approval and compliance review.</div>
          <Button variant="outline" onClick={() => {}}>Test Cashfree webhook</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Weekly procurement policy</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <ul className="list-disc list-inside text-sm text-[#5A554B] space-y-1">
            <li>Mon–Tue: collect requirements (cutoff Tue 21:00 IST)</li>
            <li>Wed–Fri: quotes, confirmations, prepayment for repeats</li>
            <li>Fri 18:00: lock confirmed orders, generate vendor PO</li>
            <li>Sat–Sun: procurement, packing, delivery</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
