import type { Address } from "viem";
import { SWAP_API } from "./config";

const ZEC = "nep141:zec.omft.near";
const BNB = "nep141:bnb.omdep.near";

export type Quote = {
  bnbOut: bigint;
  minBnbOut: bigint;
  seconds: number;
  /** Zcash address to pay. Only present on a live quote. */
  payTo: string | null;
};

type QuoteInput = {
  zatoshi: bigint;
  recipient: Address;
  /**
   * Gets the ZEC back, inside NEAR Intents, if the swap fails. Anyone can read the refund address of a
   * quote, so it is the buyer's BNB Chain address, public already, and never their Zcash one.
   */
  owner: Address;
  live?: boolean;
};

export async function quote({ zatoshi, recipient, owner, live = false }: QuoteInput): Promise<Quote> {
  const res = await fetch(`${SWAP_API}/quote`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    referrerPolicy: "no-referrer",
    body: JSON.stringify({
      dry: !live,
      swapType: "EXACT_INPUT",
      slippageTolerance: 100,
      originAsset: ZEC,
      depositType: "ORIGIN_CHAIN",
      destinationAsset: BNB,
      amount: zatoshi.toString(),
      refundTo: owner.toLowerCase(),
      refundType: "INTENTS",
      recipient,
      recipientType: "DESTINATION_CHAIN",
      deadline: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.message ?? "No route right now");
  return {
    bnbOut: BigInt(body.quote.amountOut),
    minBnbOut: BigInt(body.quote.minAmountOut),
    seconds: body.quote.timeEstimate,
    payTo: body.quote.depositAddress ?? null,
  };
}

export type Prices = { zec: number; bnb: number };

/** Dollars for one ZEC and for one BNB, as the swap service sees them. */
export async function prices(): Promise<Prices | null> {
  const res = await fetch(`${SWAP_API}/tokens`, { referrerPolicy: "no-referrer" });
  if (!res.ok) return null;
  const tokens: { assetId: string; price?: number }[] = await res.json();
  const zec = tokens.find((t) => t.assetId === ZEC)?.price;
  const bnb = tokens.find((t) => t.assetId === BNB)?.price;
  return zec && bnb && zec > 0 && bnb > 0 ? { zec, bnb } : null;
}

/** Tells the swap service about the payment, so that it does not have to find it by itself. Only saves time. */
export async function announce(payTo: string, txid: string) {
  if (!/^[0-9a-f]{64}$/i.test(txid)) return;
  await fetch(`${SWAP_API}/deposit/submit`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    referrerPolicy: "no-referrer",
    body: JSON.stringify({ txHash: txid, depositAddress: payTo }),
  }).catch(() => {});
}

/** "seen": the payment is known and Zcash is confirming it. "swapping": it is being turned into BNB. */
export type SwapStatus = "waiting" | "seen" | "swapping" | "done" | "refunded" | "failed";

export async function swapStatus(payTo: string): Promise<SwapStatus> {
  const res = await fetch(`${SWAP_API}/status?depositAddress=${encodeURIComponent(payTo)}`, {
    referrerPolicy: "no-referrer",
  });
  if (!res.ok) return "waiting";
  const { status } = await res.json();
  if (status === "SUCCESS") return "done";
  if (status === "REFUNDED") return "refunded";
  if (status === "FAILED") return "failed";
  if (status === "KNOWN_DEPOSIT_TX") return "seen";
  if (status === "PROCESSING") return "swapping";
  return "waiting";
}
