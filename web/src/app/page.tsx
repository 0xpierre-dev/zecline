"use client";

import { useRef, useState } from "react";
import { Scene } from "@/components/Scene";
import { Widget } from "@/components/Widget";

const STEPS = ["Sign once in your Zcash wallet", "Your ZEC becomes BNB on the way", "A contract buys and delivers the token"];

export default function Home() {
  const [progress, setProgress] = useState(0);
  const anchor = useRef<HTMLDivElement>(null);

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden">
      <div className="relative flex flex-1 flex-col">
        <Scene progress={progress} anchor={anchor} />
        <header className="relative flex items-center justify-between px-6 py-6 short:py-4 sm:px-10">
          <span className="font-display text-[26px] italic leading-none">zecline</span>
          <span className="rounded-full border border-line px-3 py-1 text-[12px] text-muted">Unaudited · small amounts only</span>
        </header>

        <div className="relative mx-auto my-auto grid w-full max-w-6xl grid-cols-1 items-center gap-24 px-6 pt-4 pb-10 short:gap-14 short:pt-0 short:pb-6 sm:px-10 lg:gap-12 lg:py-10 lg:grid-cols-[1.15fr_minmax(0,26rem)]">
          <div className="max-w-xl">
            <h1 className="font-display text-[clamp(2.9rem,7vw,5.4rem)] leading-[0.98] tracking-[-0.01em] short:text-[2.5rem]">
              Shielded ZEC in.
              <br />
              <em className="text-amber">BNB tokens</em> out.
            </h1>
            <p className="mt-6 max-w-md text-[17px] leading-relaxed text-muted short:mt-3 short:text-[15px]">
              Buy a Four.meme launch straight from your shielded balance. No BNB wallet to fund first, no gas to find.
            </p>
          </div>

          <div ref={anchor} className="relative">
            <span aria-hidden className="port" />
            <Widget onProgress={setProgress} />
          </div>
        </div>
      </div>

      <footer className="relative border-t border-line/70 px-6 py-5 sm:px-10">
        <ol className="mx-auto flex max-w-6xl flex-col gap-2 text-[13px] text-muted sm:flex-row sm:gap-10">
          {STEPS.map((step, i) => (
            <li key={step} className="flex items-baseline gap-3">
              <span className="font-mono text-faint">0{i + 1}</span>
              {step}
            </li>
          ))}
        </ol>
      </footer>
    </main>
  );
}
