/** Shown on the page only once filled in. */
export const CODE_URL: string | null = null;
export const VIDEO_URL: string | null = null;

/** Real payments, from the oldest to the newest. */
export const RUNS: readonly {
  paid: string;
  source: "Instant" | "Shielded" | "Transparent";
  took: string;
  zcashTx?: string;
  bscTx: string;
}[] = [
  {
    paid: "2 USDT",
    source: "Shielded",
    took: "1 min 51 s",
    bscTx: "0x7967e4537d6204dbf2093e69b39c039fc3f4c0c36c37e40cae35639a2cd35006",
  },
];
