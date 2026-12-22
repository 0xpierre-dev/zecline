const API = 'https://1click.chaindefuser.com/v0';
const ZEC = 'nep141:zec.omft.near';
const BNB = 'nep141:bnb.omdep.near';

/// Quote for `zatoshi` of ZEC paid out as BNB to `recipient`. With `dry`,
/// nothing is created; without it the answer carries the address to pay.
/// `owner` is the BNB Chain address that gets the ZEC back, inside NEAR Intents,
/// if the swap fails: a Zcash address there would be public.
export async function quoteZecToBnb({ zatoshi, recipient, owner, slippageBps = 100, dry = true }) {
  const res = await fetch(`${API}/quote`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      dry,
      swapType: 'EXACT_INPUT',
      slippageTolerance: slippageBps,
      originAsset: ZEC,
      depositType: 'ORIGIN_CHAIN',
      destinationAsset: BNB,
      amount: String(zatoshi),
      refundTo: owner.toLowerCase(),
      refundType: 'INTENTS',
      recipient,
      recipientType: 'DESTINATION_CHAIN',
      deadline: new Date(Date.now() + 3600_000).toISOString(),
    }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.message ?? `quote failed (${res.status})`);
  const q = body.quote;
  return {
    bnbOut: BigInt(q.amountOut),
    minBnbOut: BigInt(q.minAmountOut),
    seconds: q.timeEstimate,
    payTo: q.depositAddress ?? null,
  };
}
