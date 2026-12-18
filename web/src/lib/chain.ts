import { type Address, createPublicClient, erc20Abi, http, isAddress, parseAbi, zeroAddress, zeroHash } from "viem";
import { bsc } from "viem/chains";
import { BSC_RPC, FOUR_MEME, HELPER, ROUTER } from "./config";
import { routerAbi } from "./generated";
import type { Order } from "./order";

export const client = createPublicClient({ chain: bsc, transport: http(BSC_RPC) });

// Stands in for a recipient when a buy is only being priced.
const PROBE: Address = "0x000000000000000000000000000000000000dEaD";

export const helperAbi = parseAbi([
  "function getTokenInfo(address token) view returns (uint256 version, address tokenManager, address quote, uint256 lastPrice, uint256 tradingFeeRate, uint256 minTradingFee, uint256 launchTime, uint256 offers, uint256 maxOffers, uint256 funds, uint256 maxFunds, bool liquidityAdded)",
]);

export type Token = {
  address: Address;
  symbol: string;
  name: string;
  decimals: number;
  /** Share of the launch curve already filled, 0 to 1. */
  progress: number;
  /** What the launch is priced in; the zero address for BNB. */
  quote: Address;
  /** Last price times supply, in the asset the launch is priced in. */
  cap: bigint;
};

/** Accepts a token address or a four.meme link that contains one. */
export function parseToken(input: string): Address | null {
  const match = input.match(/0x[0-9a-fA-F]{40}/);
  return match && isAddress(match[0]) ? (match[0] as Address) : null;
}

export async function readToken(address: Address): Promise<Token> {
  const [info, symbol, name, decimals, supply] = await Promise.all([
    client.readContract({ address: HELPER, abi: helperAbi, functionName: "getTokenInfo", args: [address] }),
    client.readContract({ address, abi: erc20Abi, functionName: "symbol" }),
    client.readContract({ address, abi: erc20Abi, functionName: "name" }),
    client.readContract({ address, abi: erc20Abi, functionName: "decimals" }),
    client.readContract({ address, abi: erc20Abi, functionName: "totalSupply" }),
  ]);
  const [, manager, quote, lastPrice, , , , , , funds, maxFunds, liquidityAdded] = info;

  if (manager === zeroAddress) throw new Error("Not a Four.meme token");
  if (liquidityAdded) throw new Error("This token already left its launch curve");
  if (manager.toLowerCase() !== FOUR_MEME.toLowerCase()) throw new Error("This launch is not supported yet");

  return {
    address,
    symbol,
    name,
    decimals,
    progress: maxFunds > 0n ? Number((funds * 10_000n) / maxFunds) / 10_000 : 0,
    quote,
    cap: (lastPrice * supply) / 10n ** BigInt(decimals),
  };
}

/**
 * Tokens a buy of `wei` BNB would deliver right now. Runs the router's own
 * buy step in a call that changes nothing, so every fee on the way is counted.
 */
export async function estimateOut(token: Address, wei: bigint): Promise<bigint> {
  if (!ROUTER) throw new Error("The router is not deployed yet");
  const probe = { token, recipient: PROBE, minOut: 0n, maxFee: 0n, deadline: 0n, buyGas: 0n, salt: zeroHash };
  const { result } = await client.simulateContract({
    account: ROUTER,
    address: ROUTER,
    abi: routerAbi,
    functionName: "buy",
    args: [probe, wei],
    stateOverride: [{ address: ROUTER, balance: wei }],
  });
  return result;
}

/**
 * Gas the router's buy step takes for this order right now. The buy only
 * succeeds when it delivers the order's minimum, so this is the gas of a
 * real purchase, to the real recipient.
 */
export async function estimateBuyGas(order: Order, wei: bigint): Promise<bigint> {
  if (!ROUTER) throw new Error("The router is not deployed yet");
  return client.estimateContractGas({
    account: ROUTER,
    address: ROUTER,
    abi: routerAbi,
    functionName: "buy",
    args: [order, wei],
    stateOverride: [{ address: ROUTER, balance: wei }],
  });
}
