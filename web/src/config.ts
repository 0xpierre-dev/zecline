/** Shown on the page only once filled in. */
export const CODE_URL: string | null = null;
export const VIDEO_URL: string | null = "#video";

/** Real payments, from the oldest to the newest. */
export const RUNS: readonly {
  paid: string;
  source: "Instant" | "Shielded" | "Transparent";
  took: string;
  where?: string;
  zcashTx?: string;
  // Missing when the transaction would point to a purchase.
  bscTx?: string;
}[] = [
  {
    paid: "2 USDT",
    source: "Shielded",
    took: "2 min 55 s",
    bscTx: "0x56e9880a33366061154082c39f9e860010a91b673c389aa08f882d1b07ccef3a",
  },
  {
    paid: "2 USDT",
    source: "Instant",
    took: "33 s",
    bscTx: "0x784da44618e96e038e1764c81e2dd28988e2b24c978beb33c37a95b8e3892f4d",
  },
  { paid: "22.31 USDT", source: "Instant", took: "33 s", where: "Bitrefill" },
];
