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
}[] = [];
