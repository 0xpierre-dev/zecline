import { type Hex, type Log, erc20Abi, isAddressEqual, parseEventLogs } from "viem";
import { client } from "./chain";
import { ROUTER } from "./config";
import { routerAbi } from "./generated";
import { type Order, orderId } from "./order";

export type Outcome = { bought: boolean; tokens: bigint; hash: Hex };

function read(order: Order, logs: Log[], hash: Hex): Outcome | null {
  const id = orderId(order);
  const event = parseEventLogs({ abi: routerAbi, logs, eventName: ["Filled", "Refunded"] }).find((e) => e.args.id === id);
  if (!event) return null;
  const tokens = parseEventLogs({ abi: erc20Abi, logs, eventName: "Transfer" })
    .filter((t) => isAddressEqual(t.address, order.token) && isAddressEqual(t.args.to, order.recipient))
    .reduce((sum, t) => sum + t.args.value, 0n);
  return { bought: event.eventName === "Filled", tokens, hash };
}

/** What a fill transaction did to the order, or null if it reverted. */
export async function readFill(order: Order, hash: Hex) {
  const receipt = await client.waitForTransactionReceipt({ hash });
  return receipt.status === "success" ? read(order, receipt.logs, hash) : null;
}

/** Looks for a fill of the order that already happened, from `since` on. */
export async function findFill(order: Order, since?: bigint) {
  if (!ROUTER) return null;
  const id = orderId(order);
  const head = await client.getBlockNumber();
  // Public endpoints answer for 10,000 blocks at a time.
  const span = 9000n;
  let from = since ?? head - span;
  for (let i = 0; i < 12 && from <= head; i++, from += span) {
    const to = from + span - 1n < head ? from + span - 1n : head;
    const logs = await client.getLogs({ address: ROUTER, fromBlock: from, toBlock: to });
    const hit = logs.find((l) => l.topics[1] === id);
    if (hit?.transactionHash) return readFill(order, hit.transactionHash);
  }
  return null;
}
