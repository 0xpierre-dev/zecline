import type { ReactNode } from "react";
import { CODE_URL } from "@/config";
import { Arbitrum, Base, Bnb, Check, Ethereum, Polygon, Usdc, Usdt, Zec } from "./Coins";
import { Live } from "./Live";

const NETWORKS = [
  ["BNB Chain", Bnb],
  ["Ethereum", Ethereum],
  ["Base", Base],
  ["Arbitrum", Arbitrum],
  ["Polygon", Polygon],
] as const;

const AMOUNTS = [
  ["USDT", "22.28", Usdt],
  ["USDC", "22.28", Usdc],
  ["BNB", <Live key="bnb" of="bnb" />, Bnb],
] as const;

const QUESTIONS: readonly (readonly [string, ReactNode])[] = [
  [
    "How do I try it?",
    CODE_URL ? (
      <>
        <a href={`${CODE_URL}#try-it`} target="_blank" rel="noreferrer" className="link text-ink">Get the test build</a>, then pay in the <a href="/shop" target="_blank" className="link text-ink">demo shop</a>. You can look around without any ZEC.
      </>
    ) : (
      "It is a test build of Noir Wallet, with a small demo shop."
    ),
  ],
  ["Which sites work?", "Pages that show an address and an amount, or that ask your wallet to pay."],
  ["What does it cost?", "The window shows the most you can pay, and the network fee, before you approve."],
  ["Who can see my payment?", "The network the site is paid on shows the amount. NEAR sees the exchange."],
  ["What does not work yet?", "Ledger, Keystone and some contract purchases. If a page only shows a QR code, paste its address."],
  ["Is it audited?", "No. It is experimental, so use small amounts."],
];

function Tile({ title, text, wide = false, children }: { title: string; text: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={`reveal tile ${wide ? "sm:col-span-2" : ""}`}>
      <div aria-hidden className="tile-art">
        {children}
      </div>
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}

/** One coin, five networks: a line runs from the ZEC to each of them. */
function Fan() {
  return (
    <div className="w-full max-w-[34rem]">
      <Zec className="mx-auto size-12" />
      <svg viewBox="0 0 500 64" preserveAspectRatio="none" className="fan block h-14 w-full">
        {[50, 150, 250, 350, 450].map((x) => (
          <path key={x} d={`M250 2C250 40 ${x} 22 ${x} 62`} />
        ))}
      </svg>
      <div className="grid grid-cols-5">
        {NETWORKS.map(([name, Logo]) => (
          <span key={name} className="flex flex-col items-center gap-2 text-center text-[10px] leading-tight min-[360px]:text-[11px] text-muted sm:text-[13px]">
            <Logo className="size-10 sm:size-11" />
            {name}
          </span>
        ))}
      </div>
    </div>
  );
}

export function GoodToKnow() {
  return (
    <section className="mx-auto max-w-5xl px-6 pt-24 pb-10 sm:px-10 lg:pt-32">
      <h2 className="title reveal">Good to know</h2>
      <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Tile wide title="Five networks" text="Paid for real on BNB Chain, Ethereum and Base, tested with quotes on the others.">
          <Fan />
        </Tile>
        <Tile title="Dollars or coins" text="USDT, USDC or the network’s coin. No USDT on Base and Arbitrum yet.">
          <ul className="w-full max-w-[15rem]">
            {AMOUNTS.map(([name, amount, Coin]) => (
              <li key={name} className="flex items-center gap-3 border-b border-white/[0.06] py-2.5 text-[15px] last:border-0">
                <Coin className="size-8" />
                <span className="flex-1">{name}</span>
                <span className="text-muted tabular-nums">{amount}</span>
              </li>
            ))}
          </ul>
        </Tile>
        <Tile title="Your wallet stays private" text="The shop only sees the payment.">
          <dl className="w-full max-w-[15rem] text-[14px]">
            <div className="flex items-center justify-between border-b border-white/[0.06] py-3">
              <dt className="text-muted">Amount</dt>
              <dd className="tabular-nums">22.28 USDT</dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-muted">Your wallet</dt>
              <dd className="h-3.5 w-24 rounded-[4px] bg-[#3a352c]" />
            </div>
          </dl>
        </Tile>
        <Tile title="No double payment" text="A paid invoice is refused for 24 hours.">
          <div className="relative w-full max-w-[13.5rem]">
            <div className="absolute inset-x-4 -top-3 h-14 rounded-2xl bg-white/[0.035]" />
            <div className="relative flex items-center gap-3 rounded-2xl bg-[#211f1b] p-3.5 text-[14.5px]">
              <span className="grid size-7 place-items-center rounded-full bg-mint/15 text-mint">
                <Check className="size-3.5" />
              </span>
              Already paid
            </div>
          </div>
        </Tile>
        <Tile title="Refunded if it fails" text="Your ZEC comes back, minus the fees.">
          <div className="relative grid size-24 place-items-center">
            <svg viewBox="0 0 96 96" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" className="absolute inset-0 text-muted">
              <path className="refund" d="M80 30A36 36 0 1 0 84 50" strokeWidth="2.200" strokeDasharray="0.1 7" />
              <path d="M82.500 18v12.500H70" strokeWidth="2.200" />
            </svg>
            <Zec className="size-11" />
          </div>
        </Tile>
      </div>

      <div className="reveal mt-14 grid items-start gap-x-12 lg:grid-cols-2">
        {[QUESTIONS.slice(0, 3), QUESTIONS.slice(3)].map((column) => (
          <div key={column[0][0]}>
            {column.map(([question, answer]) => (
              <details key={question} className="more border-t border-line">
                <summary className="flex cursor-pointer items-center justify-between gap-6 py-4 text-[16.5px]">
                  {question}
                  <span aria-hidden className="plus" />
                </summary>
                <p className="pb-5 text-[15px] leading-relaxed text-muted">{answer}</p>
              </details>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
