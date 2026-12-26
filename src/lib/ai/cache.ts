import crypto from "crypto";

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const store = new Map<string, CacheEntry<unknown>>();

function now() {
  return Date.now();
}

export function cacheKey(parts: unknown[]): string {
  const raw = JSON.stringify(parts);
  return crypto.createHash("sha256").update(raw).digest("hex");
}

export function cacheGet<T>(key: string): T | null {
  const entry = store.get(key) as CacheEntry<T> | undefined;
  if (!entry) return null;
  if (entry.expiresAt <= now()) {
    store.delete(key);
    return null;
  }
  return entry.value;
}

export function cacheSet<T>(key: string, value: T, ttlMs: number): void {
  store.set(key, { value, expiresAt: now() + ttlMs });
}

export function cacheDel(key: string): void {
  store.delete(key);
}

export function cacheSweep(): number {
  const t = now();
  let removed = 0;
  for (const [k, v] of store.entries()) {
    if (v.expiresAt <= t) {
      store.delete(k);
      removed++;
    }
  }
  return removed;
}

export const TTL = {
  short: 30 * 1000,
  medium: 5 * 60 * 1000,
  long: 30 * 60 * 1000,
};
