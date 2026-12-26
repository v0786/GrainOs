import { AIRequest } from "./types";

export type Permission =
  | "catalogue:read"
  | "rates:read"
  | "family:read"
  | "family:write"
  | "order:read"
  | "order:write"
  | "batch:read"
  | "batch:write"
  | "payment:read"
  | "payment:write"
  | "template:write"
  | "admin:all";

const ROLE_PERMS: Record<AIRequest["actorRole"], Permission[]> = {
  owner: ["admin:all"],
  operations: ["catalogue:read", "rates:read", "family:read", "family:write", "order:read", "order:write", "batch:read", "batch:write", "payment:read"],
  procurement: ["catalogue:read", "rates:read", "batch:read", "batch:write", "order:read"],
  delivery: ["order:read", "batch:read", "family:read"],
  finance: ["order:read", "payment:read", "payment:write", "batch:read"],
  support: ["catalogue:read", "rates:read", "family:read", "order:read", "batch:read", "payment:read"],
  regional_manager: ["catalogue:read", "rates:read", "family:read", "order:read", "batch:read", "payment:read"],
  customer: ["catalogue:read", "rates:read", "family:read", "family:write", "order:read", "order:write"],
  system: ["admin:all"],
};

export function hasPermission(role: AIRequest["actorRole"], perm: Permission): boolean {
  const perms = ROLE_PERMS[role] || [];
  return perms.includes("admin:all") || perms.includes(perm);
}

export function assertPermission(role: AIRequest["actorRole"], perm: Permission): void {
  if (!hasPermission(role, perm)) {
    throw new Error(`Permission denied: ${perm} for role ${role}`);
  }
}

export function toolPermission(toolName: string): Permission {
  const map: Record<string, Permission> = {
    get_catalogue: "catalogue:read",
    get_daily_rates: "rates:read",
    lookup_contact: "family:read",
    upsert_family_registration: "family:write",
    get_my_orders: "order:read",
    create_order_draft: "order:write",
    confirm_order: "order:write",
    get_batch_status: "batch:read",
    record_payment: "payment:write",
    get_payment_status: "payment:read",
    send_whatsapp_template: "template:write",
  };
  return map[toolName] || "catalogue:read";
}
