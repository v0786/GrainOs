"use client";

import { clsx } from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

const navigation = [
  { name: "Overview", href: "/dashboard", icon: "Layout" },
  { name: "Societies", href: "/dashboard/societies", icon: "Building" },
  { name: "Families", href: "/dashboard/families", icon: "Users" },
  { name: "Catalogue", href: "/dashboard/catalogue", icon: "Package" },
  { name: "Rates", href: "/dashboard/rates", icon: "Currency" },
  { name: "Orders", href: "/dashboard/orders", icon: "ShoppingCart" },
  { name: "Batches", href: "/dashboard/batches", icon: "Clock" },
  { name: "Deliveries", href: "/dashboard/deliveries", icon: "Truck" },
  { name: "Payments", href: "/dashboard/payments", icon: "CreditCard" },
  { name: "Conversations", href: "/dashboard/conversations", icon: "MessageCircle" },
  { name: "Settings", href: "/dashboard/settings", icon: "Settings" },
];

export function Sidebar({ className }: { className?: string }) {
  const pathname = usePathname();
  return (
    <aside className={clsx("hidden md:flex w-64 flex-col border-r border-[#C8C6BE] bg-[#FFFFFF] h-full", className)}>
      <div className="p-6">
        <div className="flex items-center gap-2 mb-8">
          <div className="w-8 h-8 rounded bg-[#23613D] flex items-center justify-center text-white font-bold text-xs">G</div>
          <span className="font-bold text-lg tracking-tight">GrainOS</span>
        </div>
        <nav className="space-y-1">
          {navigation.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.name}
                href={item.href}
                className={clsx(
                  "flex items-center gap-3 px-4 py-3 text-sm rounded-lg transition",
                  isActive ? "bg-[#23613D]/10 text-[#23613D] font-medium" : "text-[#5A554B] hover:bg-[#FAF9F5]"
                )}
              >
                <span className="w-5 text-center">{getIcon(item.icon)}</span>
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>
      <Separator className="my-0" />
      <div className="p-6">
        <Button variant="outline" className="w-full text-sm" onClick={() => {}}>
          Sign out
        </Button>
      </div>
    </aside>
  );
}

function getIcon(name: string) {
  const icons: Record<string, string> = {
    Layout: "📊",
    Building: "🏢",
    Users: "👥",
    Package: "📦",
    Currency: "💱",
    ShoppingCart: "🛒",
    Clock: "📅",
    Truck: "🚚",
    CreditCard: "💳",
    MessageCircle: "💬",
    Settings: "⚙️",
  };
  return icons[name] || "•";
}

export function MobileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-white border-l border-[#C8C6BE]">
      <div className="flex items-center justify-between p-4 border-b border-[#C8C6BE]">
        <span className="font-bold text-lg">GrainOS</span>
        <button onClick={onClose} className="text-[#5A554B]">✕</button>
      </div>
      <nav className="flex-1 space-y-1 p-4 overflow-y-auto">
        {navigation.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={onClose}
              className={clsx(
                "flex items-center gap-3 px-4 py-3 text-sm rounded-lg transition block",
                isActive ? "bg-[#23613D]/10 text-[#23613D] font-medium" : "text-[#5A554B] hover:bg-[#FAF9F5]"
              )}
            >
              <span className="w-5 text-center">{getIcon(item.icon)}</span>
              {item.name}
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-[#C8C6BE]">
        <Button variant="outline" className="w-full text-sm" onClick={() => {}}>
          Sign out
        </Button>
      </div>
    </div>
  );
}
