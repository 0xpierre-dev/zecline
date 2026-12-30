import type { ReactNode } from "react";
import { Check, Usdt, Zec } from "@/components/Coins";
import { Hero } from "@/components/Hero";
import { Race } from "@/components/Race";
import { RUNS } from "@/config";

const CASES = [
  ["You close the page halfway", "The wallet keeps following the payment. When you come back, it asks whether to use it, so you do not pay twice."],
  ["The exchange fails", "The site is not charged and the ZEC is refunded to your wallet. The Activity tab shows where the refund is."],
  ["The site uses a contract", "The wallet first adds the BNB you are missing to your account, then shows you the site’s transaction to review."],
  ["The page changes before you pay", "The wallet reads it again right before sending. If the address or the amount moved, nothing leaves."],
] as const;

const LIMITS = [
  "The money reaches the site from the exchange service, not from your address. A site that checks the sender may not recognise it.",
  "A site that stops waiting after a minute may give up before a shielded payment lands.",
  "Contract purchases priced in USDT or USDC are not covered yet.",
  "Software wallets only. No Ledger, no Keystone.",
  "The payment on BNB Chain is public, and the exchange service sees the amount and the recipient.",
  "NEAR Intents also publishes shielded payments with their refund address, so the wallet uses a new one each time.",
  "A page that only shows a QR code needs its address pasted by hand.",
  "Our real payments were made on BNB Chain. The other networks have only been tested with quotes.",
  "It has not been audited. Use small amounts.",
];

function Step({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <li className="step relative grid items-center gap-x-16 gap-y-6 pl-12 md:grid-cols-2 md:pl-20">
      <span aria-hidden className="node" />
      <div>
        <h3 className="font-display text-[30px] leading-tight sm:text-[36px]">{title}</h3>
        <p className="mt-3 max-w-sm text-[16px] leading-relaxed text-muted">{text}</p>
      </div>
      <div className="reveal panel p-5 text-[14px]">{children}</div>
    </li>
  );
}

export default function Home() {
  return (
    <main id="top" className="overflow-x-clip">
      <Hero />

      <section id="video" className="mx-auto max-w-5xl scroll-mt-10 px-6 pt-24 sm:px-10 lg:pt-32">
        <h2 className="title reveal">Bitrefill doesn’t take ZEC</h2>
        <p className="reveal mt-5 max-w-lg text-[17px] leading-relaxed text-muted">We bought a gift card there with ZEC anyway. It works the same on any page that shows an address and an amount, on BNB Chain, Ethereum, Base, Arbitrum or Polygon.</p>
        <video className="reveal mt-10 w-full rounded-2xl border border-line" src="/pay-with-zec.mp4" poster="/pay-with-zec.jpg" controls muted playsInline preload="none" />
      </section>

      <section id="how" className="mx-auto max-w-5xl scroll-mt-6 px-6 pt-24 pb-28 sm:px-10 lg:pt-36">
        <h2 className="title reveal max-w-2xl">The site does nothing new. Your wallet does.</h2>
        <ol className="thread relative mt-20 space-y-24 lg:space-y-32">
          <span aria-hidden className="thread-line" />
          <Step title="The site asks as usual" text="It asks your wallet to pay, or just shows an address and an amount. Either works, and it has nothing to install or change.">
            <p className="text-muted">corner-coffee.example</p>
            <p className="mt-3 text-[17px]">House blend, 250 g</p>
            <div className="mt-4 flex h-12 items-center justify-center rounded-xl bg-ink text-[15px] font-medium text-night">Pay 2 USDT</div>
            <p className="mt-3 text-center text-[13px] text-faint">Your account on BNB Chain: 0 USDT</p>
          </Step>
          <Step title="Your wallet offers your ZEC" text="It picks up the site’s request, or reads the address and amount from the page. You check them, see the most it can cost in ZEC, and approve once.">
            <div className="flex items-center gap-4">
              <Zec className="size-14 shrink-0" />
              <span className="dashes dashes-moving h-0.5 flex-1" />
              <Usdt className="size-14 shrink-0" />
            </div>
            <div className="mt-4 flex justify-between gap-4 text-[15px] sm:text-[17px]">
              <span>0.002515 ZEC</span>
              <span>2 USDT</span>
            </div>
          </Step>
          <Step title="The site gets the exact amount" text="The ZEC is exchanged through NEAR Intents and delivered straight to the site, with a normal transaction hash.">
            <div className="flex items-center justify-between">
              <span>
                <span className="block text-muted">Received by the site</span>
                <span className="mt-1 block font-display text-[34px] leading-none">2.00 USDT</span>
              </span>
              <span className="grid size-12 place-items-center rounded-full bg-mint/15 text-mint">
                <Check className="size-6" />
              </span>
            </div>
          </Step>
        </ol>
      </section>

      <section id="speed" className="border-t border-line/60 bg-coal/60">
        <div className="mx-auto max-w-5xl px-6 py-24 sm:px-10 lg:py-32">
          <h2 className="title reveal">Same payment, three speeds</h2>
          <p className="reveal mt-5 max-w-lg text-[17px] leading-relaxed text-muted">You choose which ZEC to spend. The fastest one that can cover the payment is picked for you.</p>
          <Race />
        </div>
      </section>

      {RUNS.length > 0 && (
        <section className="mx-auto max-w-5xl px-6 pt-24 sm:px-10 lg:pt-32">
          <h2 className="title reveal">Paid for real</h2>
          <ul className="mt-10">
            {RUNS.map((run) => (
              <li key={`${run.paid} ${run.source}`} className="reveal flex flex-wrap items-baseline gap-x-8 gap-y-1 border-t border-line py-5 text-[16px]">
                <b className="w-32 font-medium">{run.paid}</b>
                <span className="w-28 text-muted">{run.source}</span>
                <span className="w-24 text-amber tabular-nums">{run.took}</span>
                {run.zcashTx && <a className="link" href={`https://mainnet.zcashexplorer.app/transactions/${run.zcashTx}`}>Zcash transaction</a>}
                {run.where && <span className="text-muted">{run.where}</span>}
                {run.bscTx && <a className="link" href={`https://bscscan.com/tx/${run.bscTx}`}>BNB Chain transaction</a>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mx-auto max-w-5xl px-6 py-24 sm:px-10 lg:py-32">
        <h2 className="title reveal max-w-xl">When a payment does not go to plan</h2>
        <dl className="mt-14 grid gap-4 md:grid-cols-2">
          {CASES.map(([title, text]) => (
            <div key={title} className="reveal panel p-6 transition-colors hover:border-faint">
              <dt className="text-[19px]">{title}</dt>
              <dd className="mt-2 text-[15px] leading-relaxed text-muted">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="border-t border-line/60">
        <div className="mx-auto grid max-w-5xl gap-10 px-6 py-24 sm:px-10 lg:grid-cols-[1fr_1.5fr] lg:py-32">
          <h2 className="title reveal">What it cannot do yet</h2>
          <ul className="text-[16px] leading-relaxed text-muted">
            {LIMITS.map((limit) => (
              <li key={limit} className="border-t border-line py-4 first:border-0 first:pt-0">{limit}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="relative overflow-hidden pt-24 text-center lg:pt-32">
        <span aria-hidden className="horizon" />
        <div className="relative px-6">
          <h2 className="title reveal mx-auto max-w-2xl">Spend ZEC where nobody takes it yet.</h2>
          <a href="#top" className="btn btn-main mt-9 inline-flex items-center px-7">
            Try the demo again
          </a>
        </div>
        <footer className="relative px-6 pt-56 pb-8 text-[13px] text-muted">
          Independent work built on the open source code of Noir Wallet. Not an official Noir Wallet release.
        </footer>
      </section>
    </main>
  );
}
