"use client";

import { type CSSProperties, useEffect, useState } from "react";
import { BSC_NODES, RUNS } from "@/config";
import { Bnb, Near, Shield, Usdt } from "./Coins";

const USDT = "0x55d398326f99059ff775485246999027b3197955";
const TRANSFER = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

type Log = { address: string; topics: string[]; data: string; blockTimestamp?: string };
type Payment = { amount: string; from: string; to: string; block: number; date: string };

const PAYMENTS = RUNS.filter((run) => run.bscTx);
const short = (topic: string) => `0x${topic.slice(26, 30)}…${topic.slice(-4)}`;
const number = (value: number) => value.toLocaleString("en-US");

/** Asks one node after the other, until one gives an answer that `keep` accepts. */
async function ask<T>(method: string, params: string[], keep: (result: unknown) => T | null): Promise<T> {
  for (const node of BSC_NODES) {
    try {
      const response = await fetch(node, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
        signal: AbortSignal.timeout(10_000),
      });
      const kept = keep((await response.json()).result);
      if (kept !== null) return kept;
    } catch {
      // The next node may answer.
    }
  }
  throw new Error("no answer");
}

const readPayment = (tx: string) =>
  ask<Payment>("eth_getTransactionReceipt", [tx], (result) => {
    const receipt = result as { status: string; blockNumber: string; logs: Log[] } | null;
    const log = receipt?.logs.find(({ address, topics }) => address === USDT && topics[0] === TRANSFER);
    if (receipt?.status !== "0x1" || !log) return null;
    return {
      amount: String(Number(BigInt(log.data)) / 1e18),
      from: short(log.topics[1]),
      to: short(log.topics[2]),
      block: Number(receipt.blockNumber),
      date: log.blockTimestamp
        ? `${new Date(Number(log.blockTimestamp) * 1000).toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short", timeZone: "UTC" })} UTC`
        : "",
    };
  });
const readAll = () => Promise.all(PAYMENTS.map((run) => readPayment(run.bscTx!)));
const readLatest = () => ask("eth_blockNumber", [], (result) => (typeof result === "string" ? Number(result) : null));

// One step along the chain, and how many blocks are drawn between the two payments.
const STEP = { x: 112, y: -64.7 };
const APART = 3;

function Cube({ at, found }: { at: number; found: boolean }) {
  return (
    <g transform={`translate(${at * STEP.x} ${at * STEP.y})`} className="cube" data-found={found}>
      <path className="cube-link" d="M40 -23 72 -41.500" />
      <path className="cube-left" d="M-44 0 0 25.400V76.400L-44 51z" />
      <path className="cube-right" d="M44 0 0 25.400V76.400L44 51z" />
      <path className="cube-top" d="M0 -25.400 44 0 0 25.400-44 0z" />
      <path className="cube-inset" d="M0 -14.500 25 0 0 14.500-25 0z" />
      <path className="cube-shine" d="M-44 0 0 25.400 44 0M0 25.400V76.400" />
    </g>
  );
}

/** Two payments, found in their blocks on BNB Chain by the visitor's own browser. */
export function Blocks() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [failed, setFailed] = useState(false);
  const [latest, setLatest] = useState(0);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    readAll().then(setPayments, () => setFailed(true));
    const follow = () => {
      if (!document.hidden) readLatest().then(setLatest, () => {});
    };
    follow();
    const timer = setInterval(follow, 3000);
    return () => clearInterval(timer);
  }, []);

  const retry = () => {
    setFailed(false);
    readAll().then(setPayments, () => setFailed(true));
  };

  const run = PAYMENTS[index];
  const payment = payments[index];

  return (
    <div className="mx-auto w-full max-w-[30rem]">
      <div className="relative">
        <svg viewBox="-190 -150 380 302" className="chain block w-full" aria-hidden>
          <g className="chain-run" style={{ "--x": `${-index * APART * STEP.x}px`, "--y": `${-index * APART * STEP.y}px` } as CSSProperties}>
            {Array.from({ length: 12 }, (_, i) => 7 - i).map((at) => (
              <Cube key={at} at={at} found={Boolean(payment) && at === index * APART} />
            ))}
          </g>
        </svg>
        {payment && (
          <span key={index} aria-hidden className="chain-coin">
            <span className="chain-beam" />
            <Usdt className="size-full" />
            <Bnb className="absolute -right-1.5 -bottom-1 size-[38%] rounded-full ring-4 ring-night" />
          </span>
        )}
      </div>

      <div className="relative -mt-2 text-center">
        <div className="film-tabs mx-auto w-fit">
          {PAYMENTS.map(({ source }, i) => {
            const Icon = source === "Instant" ? Near : Shield;
            return (
              <button key={source} type="button" aria-pressed={i === index} onClick={() => setIndex(i)}>
                <Icon className="size-5" /> {source}
              </button>
            );
          })}
        </div>
        <div aria-live="polite" className="mt-5 min-h-[12.5rem]">
          {payment ? (
            <div key={index} className="swap-in">
              <p className="font-display text-[clamp(2.1rem,6vw,2.9rem)] leading-none">{payment.amount} USDT, paid in ZEC</p>
              <p className="mt-3 text-[15px] text-muted">
                In {run.took}, on {payment.date}
              </p>
              <p className="mt-1.5 text-[15px]">
                <a className="link tabular-nums" href={`https://bscscan.com/tx/${run.bscTx}`} target="_blank" rel="noreferrer">Block {number(payment.block)} on BscScan</a>
              </p>
              <dl className="mt-6 grid grid-cols-3 gap-3 border-t border-line pt-4 text-[13px] text-muted">
                {[
                  ["Sent by the exchange", payment.from],
                  ["To my test account", payment.to],
                  ["Blocks since then", latest > payment.block ? number(latest - payment.block) : "…"],
                ].map(([name, value]) => (
                  <div key={name} className="flex flex-col-reverse gap-1">
                    <dt>{name}</dt>
                    <dd className="text-[15px] text-ink tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : failed ? (
            <p className="pt-6 text-[15px] text-muted">
              BNB Chain did not answer. <button type="button" onClick={retry} className="link text-ink">Try again</button>
            </p>
          ) : (
            <p className="pt-6 text-[15px] text-muted">Looking for it on BNB Chain</p>
          )}
        </div>
      </div>
    </div>
  );
}
