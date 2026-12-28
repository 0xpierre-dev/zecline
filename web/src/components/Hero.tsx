"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { CODE_URL, VIDEO_URL } from "@/config";
import { Demo } from "./Demo";

const Scene = dynamic(() => import("./Scene").then((module) => module.Scene), { ssr: false });

export function Hero() {
  const [progress, setProgress] = useState(0);
  const anchor = useRef<HTMLDivElement>(null);

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden">
      <Scene progress={progress} anchor={anchor} />
      <span aria-hidden className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-night to-transparent" />
      <header className="relative flex items-center justify-between px-6 py-6 short:py-4 sm:px-10">
        <span className="font-display text-[27px] leading-none">zecline</span>
        <nav className="flex items-center gap-7 text-[14px] text-muted">
          <a href="#how" className="link">How it works</a>
          <a href="#speed" className="link max-sm:hidden">Speed</a>
          {CODE_URL && <a href={CODE_URL} className="link">Code</a>}
        </nav>
      </header>

      <div className="relative mx-auto my-auto grid w-full max-w-6xl grid-cols-1 items-center gap-24 px-6 pt-4 pb-12 short:gap-14 short:pt-0 sm:px-10 lg:grid-cols-[1.15fr_minmax(0,23.5rem)] lg:gap-12 lg:py-6">
        <div className="max-w-xl">
          <h1 className="font-display text-[clamp(3rem,6.6vw,5.6rem)] leading-[0.98] tracking-[-0.015em] short:text-[2.7rem]">
            <span className="line-up">They ask for USDT.</span>
            <span className="line-up [--delay:140ms]">
              You pay in <span className="text-amber">ZEC</span>.
            </span>
          </h1>
          {VIDEO_URL && (
            <a href={VIDEO_URL} className="fade-in mt-7 inline-flex h-12 items-center rounded-xl bg-amber px-6 text-[15px] font-medium text-night transition hover:brightness-110">
              Watch a real payment
            </a>
          )}
          <p className="fade-in mt-7 max-w-md text-[17px] leading-relaxed text-muted short:mt-4 short:text-[15px]">
            Use your Zcash on sites that only take BNB or USDT, straight from Noir Wallet. The site gets the exact amount it asked for and never has to support ZEC.
          </p>
        </div>

        <div ref={anchor} className="relative mx-auto mb-[7.5rem] w-full max-w-[23.5rem]">
          <span aria-hidden className="port" data-live={progress > 0} />
          <Demo onProgress={setProgress} />
        </div>
      </div>
    </div>
  );
}
