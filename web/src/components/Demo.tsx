"use client";

import { useEffect, useRef, useState } from "react";
import { Usdt, Zec } from "./Coins";

type Source = "instant" | "shielded" | "transparent";
type Phase = "review" | "sending" | "confirming" | "swapping" | "delivered" | "closed";

// `ms` is how long a phase lasts here, `s` how long it stands for.
const TIMELINE: Record<Source, readonly { phase: Phase; ms: number; s: number }[]> = {
  instant: [
    { phase: "sending", ms: 500, s: 1 },
    { phase: "swapping", ms: 2600, s: 14 },
  ],
  shielded: [
    { phase: "sending", ms: 1300, s: 8 },
    { phase: "confirming", ms: 4200, s: 95 },
    { phase: "swapping", ms: 2000, s: 27 },
  ],
  transparent: [
    { phase: "sending", ms: 700, s: 4 },
    { phase: "confirming", ms: 4200, s: 95 },
    { phase: "swapping", ms: 2000, s: 27 },
  ],
};

const SOURCES: readonly { id: Source; name: string; balance: string; note: string }[] = [
  { id: "instant", name: "Instant", balance: "0.05", note: "From your NEAR Confidential balance. No Zcash block to wait for." },
  { id: "shielded", name: "Shielded", balance: "0.0421", note: "Arrives in a few minutes. Keep the site open. ZEC left over comes back to you." },
  { id: "transparent", name: "Transparent", balance: "0.0125", note: "Transparent ZEC shows your address and this payment on the Zcash blockchain." },
];

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, "0")}`;

function Route({ phase, progress }: { phase: Phase; progress: number }) {
  const idle = phase === "review" || phase === "closed";
  return (
    <div className="rounded-2xl bg-[#dfe8e6] px-4 pt-5 pb-4">
      <div className="flex items-center gap-3">
        <Zec className="size-12 shrink-0" />
        <div className="relative h-0.5 flex-1">
          <span className={`absolute inset-0 dashes ${idle ? "" : "dashes-moving opacity-40"}`} />
          {!idle && <span className="absolute inset-y-0 left-0 rounded-full bg-leaf" style={{ width: `${progress * 100}%` }} />}
        </div>
        <span className="relative shrink-0">
          <Usdt className="size-12" />
          {phase === "delivered" && (
            <span className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full bg-leaf text-white ring-2 ring-[#dfe8e6]">
              <Check />
            </span>
          )}
        </span>
      </div>
      <div className="mt-4 flex justify-between gap-4">
        <p className="text-[12px] text-dim">
          You pay at most
          <b className="block text-[18px] font-semibold text-ink">0.002515 ZEC</b>
        </p>
        <p className="text-right text-[12px] text-dim">
          Site receives
          <b className="block text-[18px] font-semibold text-ink">2 USDT</b>
        </p>
      </div>
    </div>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 12 12" className="size-3" aria-hidden>
      <path d="M2.5 6.4 5 8.8l4.6-5.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The wallet window, played back in the page. Nothing here talks to a wallet or a network. */
export function Demo() {
  const [source, setSource] = useState<Source>("instant");
  const [phase, setPhase] = useState<Phase>("review");
  const [time, setTime] = useState(0);
  const frame = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const timeline = TIMELINE[source];
  const total = timeline.reduce((sum, step) => sum + step.s, 0);

  const play = () => {
    const started = performance.now();
    const tick = (now: number) => {
      let elapsed = now - started;
      let before = 0;
      for (const step of timeline) {
        if (elapsed < step.ms) {
          setPhase(step.phase);
          setTime(before + (step.s * elapsed) / step.ms);
          frame.current = requestAnimationFrame(tick);
          return;
        }
        elapsed -= step.ms;
        before += step.s;
      }
      setPhase("delivered");
      setTime(total);
    };
    frame.current = requestAnimationFrame(tick);
  };

  const running = phase === "sending" || phase === "confirming" || phase === "swapping";
  const done = phase === "delivered";
  const paid = done || (phase === "closed" && time > 0);
  const reached = done ? 9 : timeline.findIndex((step) => step.phase === phase);
  const steps = timeline.map((step, index) => ({
    ...step,
    state: index < reached ? "done" : index === reached ? "now" : "next",
    label: step.phase === "sending" ? (index < reached ? "ZEC sent" : "Sending ZEC") : step.phase === "confirming" ? "Zcash confirms it" : "Site paid",
    detail:
      step.phase === "sending"
        ? "Your wallet is preparing the payment."
        : step.phase === "confirming"
          ? "Waiting for a Zcash block, one about every 75 seconds."
          : "Exchanging your ZEC for USDT.",
  }));

  return (
    <div>
      <div className="relative mx-auto max-w-[34rem] lg:mr-0">
        <div className="rounded-2xl border-2 border-ink bg-white p-6 pb-10 sm:mr-24 sm:pb-48">
          <p className="text-[13px] text-dim">corner-coffee.example</p>
          <p className="mt-4 text-[22px] font-bold tracking-tight">House blend, 250 g</p>
          <p className="mt-1 text-[15px] text-dim">Accepts USDT on BNB Chain</p>
          <button
            type="button"
            disabled={phase !== "closed"}
            onClick={() => {
              setTime(0);
              setPhase("review");
            }}
            className="mt-5 h-12 w-full max-w-60 rounded-lg bg-ink text-[15px] font-semibold text-white transition enabled:hover:bg-black disabled:bg-[#e6e6ea] disabled:text-dim"
          >
            {phase === "closed" ? (paid ? "Buy again" : "Pay 2 USDT") : paid ? "Paid. Thank you!" : "Waiting for the wallet"}
          </button>
        </div>

        <section
          aria-label="Wallet window, demonstration"
          className={`font-window relative z-10 mt-[-1.5rem] rounded-2xl bg-mist shadow-[0_24px_60px_-12px_rgb(23_19_10/0.45)] transition duration-300 sm:mt-[-11.25rem] sm:ml-auto sm:w-[23.4rem] ${
            phase === "closed" ? "pointer-events-none translate-y-4 opacity-0" : ""
          }`}
          inert={phase === "closed"}
        >
          <div className="flex h-[32.5rem] flex-col p-5">
            <header>
              <h2 className="text-[20px] leading-6 font-semibold">{done ? "Payment delivered" : running ? "Payment on its way" : "Pay with ZEC"}</h2>
              <p className="text-[13px] text-dim">corner-coffee.example</p>
            </header>
            <div className="mt-4">
              <Route phase={phase} progress={time / total} />
            </div>

            {phase === "review" || phase === "closed" ? (
              <>
                <div role="radiogroup" aria-label="Pay from" className="mt-3 grid grid-cols-2 gap-2">
                  {SOURCES.map(({ id, name, balance }) => (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={source === id}
                      onClick={() => setSource(id)}
                      className={`rounded-xl border px-3 py-2.5 text-left transition ${id === "instant" ? "col-span-2 flex items-center justify-between" : ""} ${
                        source === id ? "border-leaf bg-[#dbe7e4]" : "border-[#d8d8de] hover:border-dim"
                      }`}
                    >
                      <span>
                        <span className="block text-[14px] font-medium">{name}</span>
                        <span className="block text-[12px] text-dim">Bal. {balance} ZEC</span>
                      </span>
                      {id === "instant" && <span className="rounded-full bg-[#c3dcd5] px-2.5 py-1 text-[12px] font-medium text-leaf">In seconds</span>}
                    </button>
                  ))}
                </div>
                <p className="mt-3 px-1 text-[12px] leading-5 text-dim">{SOURCES.find(({ id }) => id === source)?.note}</p>
              </>
            ) : (
              <>
                <ol className="mt-5 space-y-3">
                  {steps.map((step) => (
                    <li key={step.phase} className="flex gap-3">
                      <span
                        className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border ${
                          step.state === "done" ? "border-leaf text-leaf" : step.state === "now" ? "spinner" : "border-[#b9b9c2]"
                        }`}
                      >
                        {step.state === "done" && <Check />}
                      </span>
                      <span className="flex-1">
                        <span className={`block text-[13px] font-medium ${step.state === "next" ? "text-dim" : ""}`}>{step.label}</span>
                        {step.state === "now" && <span className="block text-[12px] text-dim">{step.detail}</span>}
                      </span>
                      <span className={`text-[12px] tabular-nums ${step.state === "done" ? "text-leaf" : "text-dim"}`}>
                        {step.state === "done" ? clock(step.s) : step.state === "now" ? "In progress" : ""}
                      </span>
                    </li>
                  ))}
                </ol>
                <p className="mt-5 flex justify-between text-[12px] text-dim">
                  {done ? "Paid in" : source === "instant" ? "Usually under a minute" : "Usually 2 to 4 minutes"}
                  <span className="text-[14px] font-medium text-ink tabular-nums">{clock(time)}</span>
                </p>
              </>
            )}

            <div className="mt-auto flex gap-3 pt-4">
              {running || done ? (
                <button
                  type="button"
                  disabled={running}
                  onClick={() => setPhase("closed")}
                  className="h-11 flex-1 rounded-lg bg-leaf text-[14px] font-medium text-white transition enabled:hover:brightness-110 disabled:bg-[#dcdce2] disabled:text-dim"
                >
                  {done ? "Done" : "Paying"}
                </button>
              ) : (
                <>
                  <button type="button" onClick={() => setPhase("closed")} className="h-11 flex-1 rounded-lg border border-[#8d8d97] text-[14px] font-medium transition hover:bg-white">
                    Reject
                  </button>
                  <button type="button" onClick={play} className="h-11 flex-1 rounded-lg bg-leaf text-[14px] font-medium text-white transition hover:brightness-110">
                    Pay with ZEC
                  </button>
                </>
              )}
            </div>
          </div>
        </section>
      </div>
      <p className="mt-5 text-center text-[14px] lg:text-right">Try it: this is a demo, sped up. No wallet, no money.</p>
    </div>
  );
}
