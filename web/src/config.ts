export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

/** Shown on the page only once filled in. */
export const CODE_URL: string | null = "https://github.com/0xpierre-dev/zecline";
export const PROJECT_URL = "https://www.hackquest.io/projects/Zecline";
export const VIDEO_URL: string | null = "#venice";

/** Public BNB Chain nodes the judges' page may ask. next.config.ts allows the same ones. */
export const BSC_NODES = ["https://bsc-dataseed.bnbchain.org", "https://bsc-dataseed1.defibit.io"];

/** Real payments, the most telling one first. */
export const RUNS: readonly {
  paid: string;
  coin: "USDT" | "ETH" | "USDC";
  network: "BNB Chain" | "Ethereum" | "Base";
  source: "Instant" | "Shield" | "Transparent";
  took: string;
  where: string;
  // Missing when the transaction would point to a purchase.
  bscTx?: string;
}[] = [
  { paid: "10", coin: "USDC", network: "Base", source: "Instant", took: "16 s", where: "Credits on Venice AI" },
  { paid: "22.28", coin: "USDT", network: "BNB Chain", source: "Instant", took: "36 s", where: "Gift card on Bitrefill" },
  { paid: "0.010656", coin: "ETH", network: "Ethereum", source: "Instant", took: "44 s", where: "€15 added on Njalla" },
  {
    paid: "2",
    coin: "USDT",
    network: "BNB Chain",
    source: "Instant",
    took: "33 s",
    where: "Our demo shop",
    bscTx: "0x784da44618e96e038e1764c81e2dd28988e2b24c978beb33c37a95b8e3892f4d",
  },
  {
    paid: "2",
    coin: "USDT",
    network: "BNB Chain",
    source: "Shield",
    took: "2 min 55 s",
    where: "Our demo shop",
    bscTx: "0x56e9880a33366061154082c39f9e860010a91b673c389aa08f882d1b07ccef3a",
  },
];
