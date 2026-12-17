import { type Address, erc20Abi, toHex, zeroAddress } from "viem";
import { client, helperAbi } from "./chain";
import { FOUR_MEME, HELPER } from "./config";

// TokenPurchase(token, account, price, amount, cost, fee, offers, funds), none indexed.
const PURCHASE = "0x7db52723a3b2cdd6164364b3b766e65e540d7be48ffa89582956d8eaebe62942";

export type Launch = {
  address: Address;
  symbol: string;
  name: string;
  /** BNB spent on it in the window. */
  volume: bigint;
  /** Share of the launch curve already filled, 0 to 1. */
  progress: number;
};

/** Launches priced in BNB that were bought in about the last hour, most bought first. Read from the chain alone. */
export async function trending(limit = 6): Promise<Launch[]> {
  const head = await client.getBlockNumber();
  const logs = await client.request({
    method: "eth_getLogs",
    params: [{ address: FOUR_MEME, topics: [PURCHASE], fromBlock: toHex(head - 9000n), toBlock: toHex(head) }],
  });

  const volume = new Map<Address, bigint>();
  for (const { data } of logs) {
    const token = `0x${data.slice(26, 66)}` as Address;
    volume.set(token, (volume.get(token) ?? 0n) + BigInt(`0x${data.slice(258, 322)}`));
  }

  const tokens = [...volume.keys()];
  const infos = await client.multicall({
    allowFailure: true,
    contracts: tokens.map((token) => ({ address: HELPER, abi: helperAbi, functionName: "getTokenInfo", args: [token] }) as const),
  });
  const open = tokens
    .flatMap((address, i) => {
      const info = infos[i].result;
      if (!info) return [];
      const [, manager, quote, , , , , , , funds, maxFunds, liquidityAdded] = info;
      if (liquidityAdded || quote !== zeroAddress || manager.toLowerCase() !== FOUR_MEME.toLowerCase()) return [];
      const progress = maxFunds > 0n ? Number((funds * 10_000n) / maxFunds) / 10_000 : 0;
      return [{ address, volume: volume.get(address) ?? 0n, progress }];
    })
    .sort((a, b) => (b.volume > a.volume ? 1 : b.volume < a.volume ? -1 : 0))
    .slice(0, limit);

  const labels = await client.multicall({
    allowFailure: true,
    contracts: open.flatMap(
      ({ address }) =>
        [
          { address, abi: erc20Abi, functionName: "symbol" },
          { address, abi: erc20Abi, functionName: "name" },
        ] as const,
    ),
  });
  // Names come from whoever made the token: kept short, shown as plain text.
  return open.map((launch, i) => ({
    ...launch,
    symbol: String(labels[i * 2].result ?? "?").slice(0, 16),
    name: String(labels[i * 2 + 1].result ?? "").slice(0, 40),
  }));
}
