import { useSyncExternalStore } from "react";
import type { toWire } from "./order";

/** An order that was paid for and is not settled yet. Survives a reload. */
export type Pending = {
  order: ReturnType<typeof toWire>;
  payTo: string;
  symbol: string;
  decimals: number;
  zec: string;
  at: number;
  /** Block height when the order was made: where to look for its fill. */
  block?: string;
};

const KEY = "zecline.order";
const listeners = new Set<() => void>();
let cache: { raw: string | null; value: Pending | null } | null = null;

function read(): Pending | null {
  const raw = localStorage.getItem(KEY);
  if (cache?.raw !== raw) {
    let value: Pending | null = null;
    try {
      value = raw ? JSON.parse(raw) : null;
    } catch {}
    cache = { raw, value };
  }
  return cache.value;
}

export function setPending(next: Pending | null) {
  if (next) localStorage.setItem(KEY, JSON.stringify(next));
  else localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}

export function usePending() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    read,
    () => null,
  );
}
