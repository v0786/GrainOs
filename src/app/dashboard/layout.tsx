"use client";

import { useState, type ReactNode } from "react";
import { Sidebar } from "@/components/dashboard-layout";
import { MobileDrawer } from "@/components/dashboard-layout";

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex h-screen bg-[#FAF9F5]">
      <button
        className="md:hidden p-2 mr-4 text-[#5A554B]"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
      >
        ☰
      </button>
      <Sidebar />
      <MobileDrawer open={open} onClose={() => setOpen(false)} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <main className="flex-1 overflow-y-auto p-6 md:p-8">{children}</main>
      </div>
    </div>
  );
}
