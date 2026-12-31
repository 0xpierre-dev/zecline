"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { CODE_URL, PROJECT_URL, VIDEO_URL } from "@/config";
import { GitHub, Trophy, Zec } from "./Coins";
import { Demo, STEPS, TOKENS } from "./Demo";
import { Reel } from "./Reel";

const Scene = dynamic(() => import("./Scene").then((module) => module.Scene), { ssr: false });

export function Hero() {
  const [progress, setProgress] = useState(0);
  const [step, setStep] = useState(0);
  const anchor = useRef<HTMLDivElement>(null);
  const idle = progress === 0;

  // The headline and the demo change together, and stop while a payment plays.
  useEffect(() => {
    if (!idle || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setStep((n) => (n + 1) % STEPS), 3000);
    return () => clearInterval(timer);
  }, [idle]);

  return (
    <div className="relative flex min-h-dvh flex-col">
      <Scene progress={progress} anchor={anchor} />
      <header className="relative flex items-center justify-between px-6 py-6 short:py-4 sm:px-10">
        <span className="font-display text-[27px] leading-none">zecline</span>
        <nav className="flex items-center gap-7 text-[14px] text-muted max-sm:gap-5">
          <a href="#how" className="link max-sm:hidden">How it works</a>
          <a href="#speed" className="link max-sm:hidden">Speed</a>
          {CODE_URL && (
            <a href={CODE_URL} target="_blank" rel="noreferrer" className="flex items-center gap-2 font-medium text-ink transition hover:text-amber">
              <GitHub className="size-5 max-[359px]:hidden" />
              Source code
            </a>
          )}
          <a href={PROJECT_URL} target="_blank" rel="noreferrer" className="flex items-center gap-2 font-medium text-ink transition hover:text-amber">
            <Trophy className="size-5 max-[359px]:hidden" />
            <span>Hackathon<span className="max-sm:hidden"> project</span></span>
          </a>
        </nav>
      </header>

      <div className="relative mx-auto my-auto grid w-full max-w-6xl grid-cols-1 items-center gap-24 px-6 pt-4 pb-12 short:gap-14 short:pt-0 sm:px-10 lg:grid-cols-[1.15fr_minmax(0,23rem)] lg:gap-12 lg:py-6">
        <div className="max-w-xl">
          <h1 className="font-display text-[clamp(2.2rem,11.5vw,2.7rem)] leading-[1] tracking-[-0.015em] sm:text-[clamp(2.7rem,5.9vw,5rem)]">
            <span className="line-up">
              They ask for <span className="sr-only">USDT, </span>
              <span aria-hidden>
                <Reel
                  index={step % TOKENS.length}
                  items={TOKENS.map(({ name, Coin }) => (
                    <span key={name}>
                      <Coin className="coin" />
                      {name}
                    </span>
                  ))}
                />
              </span>
            </span>
            <span className="line-up [--delay:140ms]">
              You pay in{" "}
              <span aria-hidden>
                <Zec className="coin" />
              </span>
              <span className="text-amber">ZEC</span>
            </span>
          </h1>
          <div className="fade-in mt-7 max-w-md short:mt-4">
            <p className="text-[18px] leading-relaxed text-muted short:text-[15px]">Straight from Noir Wallet. The shop changes nothing.</p>
            {VIDEO_URL && (
              <a href={VIDEO_URL} className="btn-shine mt-7 inline-flex h-12 items-center gap-2.5 rounded-xl bg-amber px-6 text-[15px] font-medium text-night transition hover:brightness-110">
                <svg viewBox="0 0 12 12" className="size-3" aria-hidden>
                  <path d="M2.500 1.200v9.600L10.500 6z" fill="currentColor" />
                </svg>
                Watch a real payment
              </a>
            )}
          </div>
        </div>

        <div ref={anchor} className="relative mx-auto mb-[6.5rem] w-full max-w-[23rem]">
          <span aria-hidden className="port" data-live={progress > 0} />
          <Demo step={step} onProgress={setProgress} />
        </div>
      </div>
    </div>
  );
}
