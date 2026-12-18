import { useSyncExternalStore } from "react";
import { isAddress, isHex } from "viem";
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
      // An order kept from an earlier version of the app no longer means anything.
      if (value && !valid(value)) value = null;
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

const MARK = "#order=";
const digits = (v: unknown, max: number): v is string => typeof v === "string" && new RegExp(`^\\d{1,${max}}$`).test(v);

/** Only what an order saved by this app can look like: a link is typed by someone else. */
function valid(p: Pending): boolean {
  const o = p?.order;
  return Boolean(
    o &&
      isAddress(o.token) &&
      isAddress(o.recipient) &&
      digits(o.minOut, 78) &&
      digits(o.maxFee, 78) &&
      digits(o.deadline, 20) &&
      digits(o.buyGas, 20) &&
      isHex(o.salt) &&
      o.salt.length === 66 &&
      typeof p.payTo === "string" &&
      /^[0-9A-Za-z]{20,120}$/.test(p.payTo) &&
      typeof p.symbol === "string" &&
      p.symbol.length <= 32 &&
      Number.isInteger(p.decimals) &&
      p.decimals >= 0 &&
      p.decimals <= 36 &&
      typeof p.zec === "string" &&
      /^\d{1,12}(\.\d{1,8})?$/.test(p.zec) &&
      Number.isFinite(p.at) &&
      (p.block === undefined || digits(p.block, 20)),
  );
}

/**
 * A link that carries the whole order, to follow it from another browser. It
 * sits after the "#", which browsers never send to a server.
 */
export function toLink(pending: Pending): string {
  const bytes = new TextEncoder().encode(JSON.stringify(pending));
  const packed = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `${location.origin}/${MARK}${packed}`;
}

/** Picks an order up from the address bar, once, and never over one already saved here. */
export function restoreFromLink() {
  if (!location.hash.startsWith(MARK)) return;
  try {
    const packed = location.hash.slice(MARK.length).replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(packed), (c) => c.charCodeAt(0));
    const found: Pending = JSON.parse(new TextDecoder().decode(bytes));
    if (valid(found) && !read()) setPending(found);
  } catch {}
  history.replaceState(null, "", location.pathname + location.search);
}
