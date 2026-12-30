import { connection } from "next/server";

const TOKENS = "https://1click.chaindefuser.com/v0/tokens";
const ASSETS = { zec: "nep141:zec.omft.near", bnb: "nep141:bnb.omdep.near" };

const KEEP = 30_000;

type Token = { assetId?: unknown; price?: unknown };

let last: { prices: { zec: number; bnb: number }; at: number } | undefined;

const reply = (prices: object) => Response.json(prices, { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } });

/** Dollar prices of ZEC and BNB, from the service that quotes the payments. Asked for at most every 30 seconds. */
export async function GET() {
  await connection();
  try {
    if (last && Date.now() - last.at < KEEP) return reply(last.prices);
    const answer = await fetch(TOKENS, { signal: AbortSignal.timeout(5000), cache: "no-store" });
    const tokens = (await answer.json()) as Token[];
    const price = (id: string) => {
      const value = Number(tokens.find((token) => token.assetId === id)?.price);
      if (!(value > 0 && Number.isFinite(value))) throw new Error("No price");
      return value;
    };
    last = { prices: { zec: price(ASSETS.zec), bnb: price(ASSETS.bnb) }, at: Date.now() };
    return reply(last.prices);
  } catch {
    return Response.json({ error: "Prices unavailable" }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
