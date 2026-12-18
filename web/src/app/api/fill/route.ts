import { createPublicClient, createWalletClient, encodeFunctionData, http, isAddress, isHex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { bsc } from "viem/chains";
import { client } from "@/lib/chain";
import { BSC_RPC, MAX_FEE, ROUTER } from "@/lib/config";
import { routerAbi } from "@/lib/generated";
import { depositAddress, fromWire } from "@/lib/order";

const quiet = createPublicClient({ chain: bsc, transport: http(process.env.RELAYER_RPC || "https://rpc.48.club") });

const uint = (v: unknown) => typeof v === "string" && /^\d{1,78}$/.test(v);

function parse(body: unknown) {
  const o = (body as { order?: Record<string, unknown> } | null)?.order;
  if (!o) return null;
  if (typeof o.token !== "string" || !isAddress(o.token)) return null;
  if (typeof o.recipient !== "string" || !isAddress(o.recipient)) return null;
  if (!uint(o.minOut) || !uint(o.maxFee) || !uint(o.deadline) || !uint(o.buyGas)) return null;
  if (typeof o.salt !== "string" || !isHex(o.salt) || o.salt.length !== 66) return null;
  return fromWire(o as Parameters<typeof fromWire>[0]);
}

/**
 * Sends Router.fill for an order whose BNB has arrived. The order fixes the
 * token, the recipient and the fee cap, so this key can do nothing else with
 * the funds; it only pays the gas and takes it back from the order.
 */
export async function POST(request: Request) {
  const key = process.env.RELAYER_KEY;
  if (!key || !ROUTER) return Response.json({ error: "relayer not configured" }, { status: 503 });

  const order = parse(await request.json().catch(() => null));
  if (!order) return Response.json({ error: "bad order" }, { status: 400 });
  // An order that caps the fee below the app's own cap would have this key pay its gas for nothing.
  if (order.maxFee < MAX_FEE) return Response.json({ error: "fee cap too low" }, { status: 400 });

  const deposit = depositAddress(ROUTER, order);
  const balance = await client.getBalance({ address: deposit });
  if (balance === 0n) return Response.json({ error: "nothing to fill yet" }, { status: 409 });

  try {
    const account = privateKeyToAccount((key.trim().startsWith("0x") ? key.trim() : `0x${key.trim()}`) as `0x${string}`);
    const call = { address: ROUTER, abi: routerAbi, functionName: "fill", account } as const;
    const [gas, gasPrice] = await Promise.all([
      client.estimateContractGas({ ...call, args: [order, 0n] }),
      client.getGasPrice(),
    ]);
    // The estimate is the least a fill can run with: it holds the gas the order asks for its
    // buy, which is more than the buy should take. A little room on top, in case things moved.
    const limit = (gas * 11n) / 10n;
    const cost = limit * gasPrice;
    // An order can ask for any amount of gas, and make this key pay for it. Past twice what
    // the order pays back, leave it: the buyer can still be refunded once it has expired.
    if (cost > order.maxFee * 2n) return Response.json({ error: "too much gas for the fee" }, { status: 409 });
    const fee = cost > order.maxFee ? order.maxFee : cost;
    if (fee > balance) return Response.json({ error: "deposit too small" }, { status: 409 });

    await client.simulateContract({ ...call, args: [order, fee] });
    const wallet = createWalletClient({ account, chain: bsc, transport: http(BSC_RPC) });
    const raw = await wallet.signTransaction(
      await wallet.prepareTransactionRequest({
        to: ROUTER,
        data: encodeFunctionData({ abi: routerAbi, functionName: "fill", args: [order, fee] }),
        gas: limit,
      }),
    );
    // The transaction carries the whole order. Sent privately, nobody sees it before it is in a
    // block, so nobody can trade around it. The public route is only the fallback.
    let unseen = true;
    const hash = await quiet.sendRawTransaction({ serializedTransaction: raw }).catch(() => {
      unseen = false;
      return client.sendRawTransaction({ serializedTransaction: raw });
    });
    return Response.json({ hash, private: unseen });
  } catch {
    return Response.json({ error: "fill failed" }, { status: 502 });
  }
}
