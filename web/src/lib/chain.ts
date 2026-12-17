import { type Address, createPublicClient, erc20Abi, http, isAddress, parseAbi, zeroAddress } from "viem";
import { bsc } from "viem/chains";
import { BSC_RPC, FOUR_MEME, HELPER } from "./config";

export const client = createPublicClient({ chain: bsc, transport: http(BSC_RPC) });

const helperAbi = parseAbi([
  "function getTokenInfo(address token) view returns (uint256 version, address tokenManager, address quote, uint256 lastPrice, uint256 tradingFeeRate, uint256 minTradingFee, uint256 launchTime, uint256 offers, uint256 maxOffers, uint256 funds, uint256 maxFunds, bool liquidityAdded)",
  "function tryBuy(address token, uint256 amount, uint256 funds) view returns (address tokenManager, address quote, uint256 estimatedAmount, uint256 estimatedCost, uint256 estimatedFee, uint256 amountMsgValue, uint256 amountApproval, uint256 amountFunds)",
]);

export type Token = {
  address: Address;
  symbol: string;
  name: string;
  decimals: number;
  /** Share of the launch curve already filled, 0 to 1. */
  progress: number;
};

/** Accepts a token address or a four.meme link that contains one. */
export function parseToken(input: string): Address | null {
  const match = input.match(/0x[0-9a-fA-F]{40}/);
  return match && isAddress(match[0]) ? (match[0] as Address) : null;
}

export async function readToken(address: Address): Promise<Token> {
  const [info, symbol, name, decimals] = await Promise.all([
    client.readContract({ address: HELPER, abi: helperAbi, functionName: "getTokenInfo", args: [address] }),
    client.readContract({ address, abi: erc20Abi, functionName: "symbol" }),
    client.readContract({ address, abi: erc20Abi, functionName: "name" }),
    client.readContract({ address, abi: erc20Abi, functionName: "decimals" }),
  ]);
  const [, manager, quote, , , , , , , funds, maxFunds, liquidityAdded] = info;

  if (manager === zeroAddress) throw new Error("Not a Four.meme token");
  if (liquidityAdded) throw new Error("This token already left its launch curve");
  if (manager.toLowerCase() !== FOUR_MEME.toLowerCase() || quote !== zeroAddress)
    throw new Error("Only launches priced in BNB are supported for now");

  return {
    address,
    symbol,
    name,
    decimals,
    progress: maxFunds > 0n ? Number((funds * 10_000n) / maxFunds) / 10_000 : 0,
  };
}

/** Tokens a buy of `wei` BNB would return right now. */
export async function estimateOut(token: Address, wei: bigint): Promise<bigint> {
  const res = await client.readContract({
    address: HELPER,
    abi: helperAbi,
    functionName: "tryBuy",
    args: [token, 0n, wei],
  });
  return res[2];
}

export function tokenBalance(token: Address, owner: Address) {
  return client.readContract({ address: token, abi: erc20Abi, functionName: "balanceOf", args: [owner] });
}
