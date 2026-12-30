import type { ReactNode } from "react";
import { Check, GiftCard, Near, Usdt, Zec } from "@/components/Coins";
import { Hero } from "@/components/Hero";
import { Horizon } from "@/components/Horizon";
import { Race } from "@/components/Race";
import { RUNS } from "@/config";

const DETAILS = [
  ["Where does it work?", "On any page that shows an address and an amount in USDT, USDC or the network’s own coin, on BNB Chain, Ethereum, Base, Arbitrum or Polygon. Our real payments were made on BNB Chain; the others were only tested with quotes. If a page only shows a QR code, paste its address."],
  ["What if something goes wrong?", "If the exchange fails, the ZEC is refunded to your wallet. If you close the page, the payment is still followed, and the wallet stops you from paying twice. If the address or the amount changes before you pay, nothing is sent."],
  ["What is private?", "The shop is paid by the exchange service, so it does not see your wallet. The payment it receives is public on BNB Chain, and NEAR sees the swap. Shielded payments are listed in the NEAR explorer with a refund address, a new one each time."],
  ["What can it not do yet?", "Ledger and Keystone are not supported. Purchases through a contract only work when priced in the network’s own coin. A site that checks who sent the money may not recognise it."],
  ["Can I trust it?", "It is experimental and has not been audited. Use small amounts."],
] as const;

function Step({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <li className="step relative grid items-center gap-x-16 gap-y-6 pl-12 md:grid-cols-2 md:pl-20">
      <span aria-hidden className="thread-line" />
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
        <h2 className="title reveal">Bitrefill doesn’t take ZEC.</h2>
        <p className="reveal mt-5 max-w-lg text-[17px] leading-relaxed text-muted">We bought a gift card there with ZEC anyway.</p>
        <video className="video mt-12 w-full rounded-2xl" src="/pay-with-zec.mp4" poster="/pay-with-zec.jpg" controls muted playsInline preload="none" />
      </section>

      <section id="how" className="mx-auto max-w-5xl scroll-mt-6 px-6 pt-24 pb-28 sm:px-10 lg:pt-36">
        <h2 className="title reveal max-w-2xl">The site does nothing new. Your wallet does.</h2>
        <ol className="mt-20 grid gap-(--gap) [--gap:6rem] lg:[--gap:8rem]">
          <Step title="The site asks as usual" text="It asks your wallet, or just shows an address and an amount.">
            <p className="flex items-center gap-4 text-[17px]">
              <GiftCard className="h-10 shrink-0" /> €20 gift card
            </p>
            <div className="mt-4 flex h-12 items-center justify-center rounded-xl bg-ink text-[15px] font-medium text-night">Pay 22.31 USDT</div>
            <p className="mt-3 text-center text-[13px] text-faint">Your account on BNB Chain: 0 USDT</p>
          </Step>
          <Step title="Your wallet offers your ZEC" text="It reads the request or the page. You check, then approve once.">
            <div className="flex items-center gap-4">
              <Zec className="size-14 shrink-0" />
              <span className="dashes dashes-moving h-0.5 flex-1" />
              <Usdt className="size-14 shrink-0" />
            </div>
            <div className="mt-4 flex justify-between gap-4 text-[15px] sm:text-[17px]">
              <span>0.0243 ZEC</span>
              <span>22.31 USDT</span>
            </div>
          </Step>
          <Step title="The site gets the exact amount" text="Your ZEC is exchanged on the way and delivered straight to the site.">
            <div className="flex items-center justify-between">
              <span>
                <span className="block text-muted">Received by the site</span>
                <span className="mt-1 block font-display text-[34px] leading-none">22.31 USDT</span>
                <span className="mt-4 flex items-center gap-2 text-[13px] text-muted">
                  <Near className="size-5" /> through NEAR Intents
                </span>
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
          <h2 className="title reveal">Three ways to pay</h2>
          <p className="reveal mt-5 max-w-lg text-[17px] leading-relaxed text-muted">You choose which ZEC to spend.</p>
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

      <section className="mx-auto grid max-w-5xl gap-10 px-6 pt-24 pb-10 sm:px-10 lg:grid-cols-[1fr_1.6fr] lg:pt-32">
        <h2 className="title reveal">Good to know</h2>
        <div className="reveal">
          {DETAILS.map(([question, answer]) => (
            <details key={question} className="more group border-t border-line first:border-0" name="details">
              <summary className="flex cursor-pointer items-center justify-between gap-6 py-5 text-[18px]">
                {question}
                <span aria-hidden className="plus" />
              </summary>
              <p className="max-w-xl pb-6 text-[15.5px] leading-relaxed text-muted">{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="relative overflow-hidden pt-28 text-center lg:pt-36">
        <Horizon />
        <div className="relative px-6">
          <h2 className="reveal mx-auto max-w-3xl font-display text-[clamp(2.8rem,6vw,5rem)] leading-[1] tracking-[-0.015em] text-balance">Spend ZEC where nobody takes it.</h2>
          <a href="#top" className="btn-shine mt-10 inline-flex h-12 items-center rounded-xl bg-amber px-7 text-[15px] font-medium text-night transition hover:brightness-110">
            Try the demo
          </a>
        </div>
        <footer className="relative px-6 pt-[22rem] pb-8 text-[13px] text-muted">Built on Noir Wallet’s open source code. Not an official release.</footer>
      </section>
    </main>
  );
}
