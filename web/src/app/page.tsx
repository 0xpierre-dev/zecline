import type { ReactNode } from "react";
import { Base, Bnb, Check, Ethereum, GiftCard, Near, Shield, Usdc, Usdt, Zec } from "@/components/Coins";
import { Film } from "@/components/Film";
import { GoodToKnow } from "@/components/GoodToKnow";
import { Hero } from "@/components/Hero";
import { Live } from "@/components/Live";
import { Outro } from "@/components/Outro";
import { Race } from "@/components/Race";
import { RUNS } from "@/config";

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

      <section id="video" className="mx-auto max-w-[78rem] scroll-mt-10 pt-24 lg:pt-32">
        <Film />
      </section>

      <section id="how" className="mx-auto max-w-5xl scroll-mt-6 px-6 pt-24 pb-28 sm:px-10 lg:pt-36">
        <h2 className="title reveal max-w-2xl">The site does nothing new, your wallet does</h2>
        <ol className="mt-20 grid gap-(--gap) [--gap:6rem] lg:[--gap:8rem]">
          <Step title="The site asks as usual" text="It asks your wallet, or just shows an address and an amount.">
            <p className="flex items-center gap-4 text-[17px]">
              <GiftCard className="h-10 shrink-0" /> €20 gift card
            </p>
            <div className="mt-4 flex h-12 items-center justify-center rounded-xl bg-ink text-[15px] font-medium text-night">Pay 22.28 USDT</div>
            <p className="mt-3 text-center text-[13px] text-faint">Your account on BNB Chain: 0 USDT</p>
          </Step>
          <Step title="Your wallet offers your ZEC" text="It reads the request or the page. You check, then approve once.">
            <div className="flex items-center gap-4">
              <Zec className="size-14 shrink-0" />
              <span className="dashes dashes-moving h-0.5 flex-1" />
              <Usdt className="size-14 shrink-0" />
            </div>
            <div className="mt-4 flex justify-between gap-4 text-[15px] sm:text-[17px]">
              <span><Live of="zec" /> ZEC</span>
              <span>22.28 USDT</span>
            </div>
          </Step>
          <Step title="The site gets the exact amount" text="Your ZEC is exchanged on the way and delivered straight to the site.">
            <div className="flex items-center justify-between">
              <span>
                <span className="block text-muted">Received by the site</span>
                <span className="mt-1 block font-display text-[34px] leading-none">22.28 USDT</span>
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

      <section className="mx-auto max-w-5xl px-6 pt-24 sm:px-10 lg:pt-32">
        <h2 className="title reveal">Paid for real</h2>
        <ul className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {RUNS.map((run, index) => {
            const Source = run.source === "Instant" ? Near : Shield;
            const Coin = { USDT: Usdt, USDC: Usdc, ETH: Ethereum }[run.coin];
            const Network = { "BNB Chain": Bnb, Base, Ethereum: null }[run.network];
            return (
              <li key={`${run.paid} ${run.source}`} className={`reveal tile ${index < 3 ? "lg:col-span-2" : "lg:col-span-3"}`}>
                <div className="flex items-start justify-between">
                  <span className="relative">
                    <Coin className="size-12" />
                    {Network && <Network className="absolute -right-1.5 -bottom-1 size-[22px] rounded-full ring-[3px] ring-[#151412]" />}
                  </span>
                  <span className="flex items-center gap-2 rounded-full bg-white/[0.05] py-1.5 pr-3 pl-2 text-[13px]">
                    <Source className="size-4" /> {run.source}
                  </span>
                </div>
                <p className="mt-9! font-display text-[2.6rem]! leading-none! text-ink!">
                  {run.paid} <span className="text-[0.55em] text-muted">{run.coin}</span>
                </p>
                <p>{run.where}, on {run.network}</p>
                <div className="mt-7 flex items-baseline justify-between gap-4 border-t border-white/[0.06] pt-4 text-[14px] whitespace-nowrap">
                  <span className="tabular-nums">{run.took}</span>
                  {run.bscTx ? (
                    <a className="link text-muted" href={`https://bscscan.com/tx/${run.bscTx}`} target="_blank" rel="noreferrer">
                      BscScan
                    </a>
                  ) : (
                    <a className="link text-muted" href={{ USDT: "#video", ETH: "#njalla", USDC: "#venice" }[run.coin]}>
                      Watch it
                    </a>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <GoodToKnow />

      <Outro href="#top" label="Try the demo" />
    </main>
  );
}
