import { connection } from "next/server";

const TOKENS = "https://1click.chaindefuser.com/v0/tokens";
const ASSETS = { zec: "nep141:zec.omft.near", bnb: "nep141:bnb.omdep.near" };

type Token = { assetId?: unknown; price?: unknown };

/** Dollar prices of ZEC and BNB, from the service that quotes the payments. Kept 30 seconds by the CDN. */
export async function GET() {
  await connection();
  try {
    const answer = await fetch(TOKENS, { signal: AbortSignal.timeout(5000), cache: "no-store" });
    const tokens = (await answer.json()) as Token[];
    const price = (id: string) => {
      const value = Number(tokens.find((token) => token.assetId === id)?.price);
      if (!(value > 0 && Number.isFinite(value))) throw new Error("No price");
      return value;
    };
    return Response.json(
      { zec: price(ASSETS.zec), bnb: price(ASSETS.bnb) },
      { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } },
    );
  } catch {
    return Response.json({ error: "Prices unavailable" }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
