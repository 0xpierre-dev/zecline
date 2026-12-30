import type { CSSProperties, ReactNode } from "react";
import { CODE_URL } from "@/config";
import { Bnb, Shield, Usdc, Usdt } from "./Coins";

const NETWORKS = [
  ["BNB Chain", "#f3ba2f"],
  ["Ethereum", "#8c9eff"],
  ["Base", "#3c7dff"],
  ["Arbitrum", "#28a0f0"],
  ["Polygon", "#9a6bff"],
] as const;

const QUESTIONS: readonly (readonly [string, ReactNode])[] = [
  [
    "How do I try it?",
    CODE_URL ? (
      <>
        It is a test build of Noir Wallet. <a href={CODE_URL} className="link text-ink">Get it on GitHub</a>.
      </>
    ) : (
      "It is a test build of Noir Wallet, with a small demo shop."
    ),
  ],
  ["Which sites work?", "Any page that shows an address and an amount, or that asks your wallet to pay."],
  ["What does it cost?", "The window shows the most you can pay, and the network fee, before you approve."],
  ["Who can see my payment?", "BNB Chain shows the amount. NEAR sees the exchange."],
  ["What does not work yet?", "Ledger, Keystone and some contract purchases. If a page only shows a QR code, paste its address."],
  ["Is it audited?", "No. It is experimental, so use small amounts."],
];

function Mark({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-8 text-amber" aria-hidden>
      {children}
    </svg>
  );
}

export function GoodToKnow() {
  return (
    <section className="mx-auto max-w-5xl px-6 pt-24 pb-10 sm:px-10 lg:pt-32">
      <h2 className="title reveal">Good to know</h2>
      <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="reveal tile sm:col-span-2">
          <ul className="flex flex-wrap gap-2">
            {NETWORKS.map(([name, color]) => (
              <li key={name} className="chip" style={{ "--dot": color } as CSSProperties}>
                {name}
              </li>
            ))}
          </ul>
          <div>
            <h3>Five networks</h3>
            <p>Our real payments were on BNB Chain. The others were tested with quotes.</p>
          </div>
        </div>
        <div className="reveal tile">
          <div className="flex -space-x-2.5">
            {[Usdt, Usdc, Bnb].map((Coin, n) => (
              <Coin key={n} className="size-11 rounded-full ring-4 ring-coal" />
            ))}
          </div>
          <div>
            <h3>Dollars or coins</h3>
            <p>USDT, USDC or the network’s own coin.</p>
          </div>
        </div>
        <div className="reveal tile">
          <Shield className="size-8 text-amber" />
          <div>
            <h3>The shop never sees your wallet</h3>
            <p>Only the payment is public.</p>
          </div>
        </div>
        <div className="reveal tile">
          <Mark>
            <rect x="8" y="8" width="12" height="12" rx="3" />
            <path d="M16 8V7a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3v6a3 3 0 0 0 3 3h1M11.500 14.200l2 2 3.500-3.800" />
          </Mark>
          <div>
            <h3>Never paid twice</h3>
            <p>Even if you close the page.</p>
          </div>
        </div>
        <div className="reveal tile">
          <Mark>
            <path d="M4 5v5h5M4.600 10A8 8 0 1 1 4 14" />
          </Mark>
          <div>
            <h3>Refunded if it fails</h3>
            <p>And if the page changes, nothing is sent.</p>
          </div>
        </div>
      </div>

      <div className="reveal mt-14 lg:columns-2 lg:gap-12">
        {QUESTIONS.map(([question, answer]) => (
          <details key={question} className="more break-inside-avoid border-t border-line" name="questions">
            <summary className="flex cursor-pointer items-center justify-between gap-6 py-4 text-[16.5px]">
              {question}
              <span aria-hidden className="plus" />
            </summary>
            <p className="pb-5 text-[15px] leading-relaxed text-muted">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
