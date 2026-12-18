import type { Address } from "viem";

export const FOUR_MEME: Address = "0x5c952063c7fc8610FFDB798152D69F0B9550762b";
export const HELPER: Address = "0xF251F83e40a78868FcfA3FA4599Dad6494E46034";
export const USDT: Address = "0x55d398326f99059fF775485246999027B3197955";
/** ZEC as it exists on BNB Chain, pegged by Binance. Some launches are priced in it. */
export const ZEC_ON_BNB: Address = "0x1Ba42e5193dfA8B03D15dd1B86a3113bbBEF8Eeb";

export const ROUTER = (process.env.NEXT_PUBLIC_ROUTER || undefined) as Address | undefined;
export const BSC_RPC = process.env.NEXT_PUBLIC_BSC_RPC || "https://bsc-rpc.publicnode.com";
export const SWAP_API = "https://1click.chaindefuser.com/v0";

/** What whoever fills an order may keep at most, in wei: a few times the usual gas. */
export const MAX_FEE = 100_000_000_000_000n;
export const ORDER_TTL = 2 * 60 * 60;
/** How far the price may move between the quote and the buy before the order refunds instead. */
export const SLIPPAGE_BPS = 500n;
/** Gas an order asks for its buy, in percent of what the buy takes when the order is made. */
export const BUY_GAS_PERCENT = 150n;
