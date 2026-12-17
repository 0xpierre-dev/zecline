import type { NoirZcashWalletAdapter } from "@rhea-finance/zcash-wallet-adapter/noir-wallet";

export type Wallet = { shielded: string; transparent: string; balance: string };

let adapter: NoirZcashWalletAdapter | null = null;

async function load() {
  if (!adapter) {
    const { NoirZcashWalletAdapter } = await import("@rhea-finance/zcash-wallet-adapter/noir-wallet");
    adapter = new NoirZcashWalletAdapter({ network: "mainnet" });
  }
  return adapter;
}

export async function hasWallet() {
  return (await load()).detect();
}

export async function connect(): Promise<Wallet> {
  const noir = await load();
  const { shielded, transparent } = await noir.connect();
  const balance = await noir.getBalance();
  return { shielded, transparent, balance: balance.shielded };
}

/** Pays from the shielded balance. Returns the Zcash transaction id. */
export async function pay(to: string, zec: string): Promise<string> {
  const noir = await load();
  return noir.signAndSendTransaction({ to, amount: zec, fundingSource: "shielded" });
}
