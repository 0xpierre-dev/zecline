"use client";

import { useSyncExternalStore } from "react";

type Prices = { zec: number; bnb: number; live: boolean };

// What a payment can cost at most over its price: fees and slippage of the recorded purchase.
const COST = 1.0213;
const EVERY = 30_000;
// Shown until the first answer, or when there is none.
const RECORDED: Prices = { zec: 938.32, bnb: 460.9, live: false };

let prices = RECORDED;
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

async function refresh() {
  if (document.hidden) return;
  try {
    const answer = await fetch("/api/prices");
    if (!answer.ok) return;
    const { zec, bnb } = await answer.json();
    if (!(zec > 0 && bnb > 0)) return;
    prices = { zec, bnb, live: true };
    listeners.forEach((listener) => listener());
  } catch {
    // The last prices stay.
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    void refresh();
    timer = setInterval(refresh, EVERY);
    document.addEventListener("visibilitychange", refresh);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    }
  };
}

const usePrices = () => useSyncExternalStore(subscribe, () => prices, () => RECORDED);

/** A price in dollars, in ZEC or BNB at the price of the moment. The recorded gift card's by default. */
export function Live({ of, usd = 22.28 }: { of: "zec" | "bnb"; usd?: number }) {
  const { zec, bnb } = usePrices();
  const amount = of === "zec" ? ((usd * COST) / zec).toFixed(5) : (usd / bnb).toFixed(4);
  return (
    <span key={amount} className="tick tabular-nums">
      {amount}
    </span>
  );
}

/** What one ZEC is worth now. Empty while it is not known. */
export function Rate() {
  const { zec, live } = usePrices();
  return live ? (
    <span key={zec} className="tick tabular-nums">
      1 ZEC = ${zec.toFixed(2)}
    </span>
  ) : null;
}
