import { type Address, erc20Abi, toHex } from "viem";
import { client, helperAbi } from "./chain";
import { FOUR_MEME, HELPER } from "./config";

// TokenPurchase(token, account, price, amount, cost, fee, offers, funds), none indexed.
const PURCHASE = "0x7db52723a3b2cdd6164364b3b766e65e540d7be48ffa89582956d8eaebe62942";

export type Launch = {
  address: Address;
  symbol: string;
  name: string;
  /** Purchases in the window. */
  buys: number;
  /** Share of the launch curve already filled, 0 to 1. */
  progress: number;
  quote: Address;
  /** Last price times supply, in the asset the launch is priced in. */
  cap: bigint;
};

/** Launches still on their curve that were bought in about the last hour, most bought first. Read from the chain alone. */
export async function trending(limit = 6): Promise<Launch[]> {
  const head = await client.getBlockNumber();
  const logs = await client.request({
    method: "eth_getLogs",
    params: [{ address: FOUR_MEME, topics: [PURCHASE], fromBlock: toHex(head - 9000n), toBlock: toHex(head) }],
  });

  const buys = new Map<Address, number>();
  for (const { data } of logs) {
    const token = `0x${data.slice(26, 66)}` as Address;
    buys.set(token, (buys.get(token) ?? 0) + 1);
  }

  const tokens = [...buys.keys()];
  const infos = await client.multicall({
    allowFailure: true,
    contracts: tokens.map((token) => ({ address: HELPER, abi: helperAbi, functionName: "getTokenInfo", args: [token] }) as const),
  });
  const open = tokens
    .flatMap((address, i) => {
      const info = infos[i].result;
      if (!info) return [];
      const [, manager, quote, price, , , , , , funds, maxFunds, liquidityAdded] = info;
      if (liquidityAdded || manager.toLowerCase() !== FOUR_MEME.toLowerCase()) return [];
      const progress = maxFunds > 0n ? Number((funds * 10_000n) / maxFunds) / 10_000 : 0;
      return [{ address, buys: buys.get(address) ?? 0, progress, quote, price }];
    })
    .sort((a, b) => b.buys - a.buys || b.progress - a.progress)
    .slice(0, limit);

  const facts = await client.multicall({
    allowFailure: true,
    contracts: open.flatMap(
      ({ address }) =>
        [
          { address, abi: erc20Abi, functionName: "symbol" },
          { address, abi: erc20Abi, functionName: "name" },
          { address, abi: erc20Abi, functionName: "totalSupply" },
        ] as const,
    ),
  });
  // Names come from whoever made the token: kept short, shown as plain text.
  return open.map(({ price, ...launch }, i) => ({
    ...launch,
    symbol: String(facts[i * 3].result ?? "?").slice(0, 16),
    name: String(facts[i * 3 + 1].result ?? "").slice(0, 40),
    cap: (price * BigInt(facts[i * 3 + 2].result ?? 0)) / 10n ** 18n,
  }));
}
