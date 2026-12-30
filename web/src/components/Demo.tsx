"use client";

import { type CSSProperties, type PointerEvent, useEffect, useRef, useState } from "react";
import { Bolt, Check, Eye, Shield, Usdt, Zec } from "./Coins";

type Source = "instant" | "shielded" | "transparent";
type Phase = "review" | "sending" | "confirming" | "swapping" | "delivered" | "rejected";

// `ms` is how long a phase lasts here, `s` how long it stands for.
const TIMELINE: Record<Source, readonly { phase: Phase; ms: number; s: number }[]> = {
  instant: [
    { phase: "sending", ms: 600, s: 1 },
    { phase: "swapping", ms: 2800, s: 32 },
  ],
  shielded: [
    { phase: "sending", ms: 1300, s: 8 },
    { phase: "confirming", ms: 4400, s: 95 },
    { phase: "swapping", ms: 2200, s: 27 },
  ],
  transparent: [
    { phase: "sending", ms: 700, s: 4 },
    { phase: "confirming", ms: 4400, s: 95 },
    { phase: "swapping", ms: 2200, s: 27 },
  ],
};

const SOURCES = [
  { id: "instant", name: "Instant", balance: "0.05", Icon: Bolt, note: "From your NEAR Confidential balance. No Zcash block to wait for." },
  { id: "shielded", name: "Shielded", balance: "0.0421", Icon: Shield, note: "Arrives in a few minutes. Keep the site open. ZEC left over comes back to you." },
  { id: "transparent", name: "Transparent", balance: "0.0125", Icon: Eye, note: "Transparent ZEC shows your address and this payment on the Zcash blockchain." },
] as const;

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, "0")}`;

function Route({ running, done, progress, dim }: { running: boolean; done: boolean; progress: number; dim: boolean }) {
  return (
    <div className="rounded-2xl border border-line/80 bg-gradient-to-b from-[#221d12] to-[#14120e] px-4 pt-5 pb-4">
      <div className="flex items-center gap-3">
        <Zec className="size-12 shrink-0" />
        <div className="relative h-0.5 flex-1">
          <span className={`dashes absolute inset-0 ${running ? "dashes-moving opacity-35" : done ? "opacity-0" : "opacity-60"}`} />
          {(running || done) && <span className="route-fill absolute inset-y-0 left-0 rounded-full" style={{ width: `${progress * 100}%` }} data-done={done} />}
          {running && [0, 1, 2].map((n) => <span key={n} className="mote" style={{ "--n": n } as CSSProperties} />)}
        </div>
        <span className="relative shrink-0">
          {done && <span className="burst" />}
          <Usdt className="size-12" />
          {done && (
            <span className="pop absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full bg-mint text-night ring-[3px] ring-[#17150f]">
              <Check className="size-3" />
            </span>
          )}
        </span>
      </div>
      <div className={`mt-4 flex justify-between gap-4 transition-opacity duration-200 ${dim ? "opacity-30" : ""}`}>
        <p className="text-[12px] text-muted">
          You pay at most
          <b className="block text-[18px] font-medium text-ink tabular-nums">0.002515 ZEC</b>
        </p>
        <p className="text-right text-[12px] text-muted">
          Site receives
          <b className="block text-[18px] font-medium text-ink tabular-nums">2 USDT</b>
        </p>
      </div>
    </div>
  );
}

/** The wallet window, played back in the page. Nothing here talks to a wallet or a network. */
export function Demo({ onProgress }: { onProgress: (progress: number) => void }) {
  const [source, setSource] = useState<Source>("instant");
  const [phase, setPhase] = useState<Phase>("review");
  const [time, setTime] = useState(0);
  const [quoting, setQuoting] = useState(false);
  const frame = useRef(0);
  const quote = useRef<ReturnType<typeof setTimeout>>(undefined);
  const card = useRef<HTMLElement>(null);

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      clearTimeout(quote.current);
    },
    [],
  );

  const timeline = TIMELINE[source];
  const total = timeline.reduce((sum, step) => sum + step.s, 0);

  const choose = (next: Source) => {
    if (next === source) return;
    setSource(next);
    setQuoting(true);
    clearTimeout(quote.current);
    quote.current = setTimeout(() => setQuoting(false), 350);
  };

  const play = () => {
    const started = performance.now();
    const length = timeline.reduce((sum, step) => sum + step.ms, 0);
    const tick = (now: number) => {
      let elapsed = Math.max(0, now - started);
      let before = 0;
      onProgress(Math.min(0.95, 0.1 + (0.85 * elapsed) / length));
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
      onProgress(1);
    };
    frame.current = requestAnimationFrame(tick);
  };

  const reset = () => {
    setTime(0);
    setPhase("review");
    onProgress(0);
  };

  const tilt = (event: PointerEvent<HTMLElement>) => {
    const box = card.current?.getBoundingClientRect();
    if (!box || event.pointerType !== "mouse") return;
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    card.current?.style.setProperty("--ry", `${(x - 0.5) * 7}deg`);
    card.current?.style.setProperty("--rx", `${(0.5 - y) * 5}deg`);
    card.current?.style.setProperty("--mx", `${x * 100}%`);
    card.current?.style.setProperty("--my", `${y * 100}%`);
  };
  const level = () => {
    card.current?.style.setProperty("--rx", "0deg");
    card.current?.style.setProperty("--ry", "0deg");
  };

  const running = phase === "sending" || phase === "confirming" || phase === "swapping";
  const done = phase === "delivered";
  const reached = done ? timeline.length : timeline.findIndex((step) => step.phase === phase);

  return (
    <>
      <section
        ref={card}
        aria-label="Wallet window, demonstration"
        onPointerMove={tilt}
        onPointerLeave={level}
        className="window window-in relative flex h-[31.75rem] flex-col rounded-[22px] p-4"
        data-done={done}
      >
        <header className="flex items-center gap-3 px-1">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#2b2417] pb-0.5 font-display text-[20px] text-amber" aria-hidden>
            c
          </span>
          <span>
            <h2 className="text-[17px] leading-5 font-medium" aria-live="polite">
              {done ? "Payment delivered" : running ? "Payment on its way" : "Pay with ZEC"}
            </h2>
            <p className="text-[12px] text-muted">corner-coffee.example</p>
          </span>
        </header>

        <div className="mt-4">
          <Route running={running} done={done} progress={time / total} dim={quoting} />
        </div>

        {running || done ? (
          <div key="progress" className="swap-in px-1">
            <ol className="mt-5 space-y-3.5">
              {timeline.map((step, index) => {
                const state = index < reached ? "done" : index === reached ? "now" : "next";
                const label = step.phase === "sending" ? (state === "done" ? "ZEC sent" : "Sending ZEC") : step.phase === "confirming" ? "Zcash confirms it" : "Site paid";
                const detail =
                  step.phase === "sending"
                    ? "Your wallet is preparing the payment."
                    : step.phase === "confirming"
                      ? "Waiting for a Zcash block, one about every 75 seconds."
                      : "Exchanging your ZEC for USDT.";
                return (
                  <li key={step.phase} className="flex gap-3">
                    <span
                      className={`mt-px grid size-5 shrink-0 place-items-center rounded-full ${
                        state === "done" ? "pop bg-mint/15 text-mint" : state === "now" ? "spinner" : "border border-line"
                      }`}
                    >
                      {state === "done" && <Check className="size-3" />}
                    </span>
                    <span className="flex-1">
                      <span className={`block text-[13.5px] transition-colors ${state === "next" ? "text-faint" : ""}`}>{label}</span>
                      <span className={`detail text-[12px] text-muted ${state === "now" ? "detail-open" : ""}`}>
                        <span>{detail}</span>
                      </span>
                    </span>
                    <span className={`text-[12px] tabular-nums ${state === "done" ? "text-mint" : "text-muted"}`}>
                      {state === "done" ? clock(step.s) : state === "now" ? "In progress" : ""}
                    </span>
                  </li>
                );
              })}
            </ol>
            <p className="mt-4 flex items-baseline justify-between border-t border-line/70 pt-3 text-[12px] text-muted">
              {done ? "Paid in" : source === "instant" ? "Usually under a minute" : "Usually 2 to 4 minutes"}
              <span className="font-display text-[26px] leading-none text-ink tabular-nums">{clock(time)}</span>
            </p>
          </div>
        ) : (
          <div key="review">
            <div role="radiogroup" aria-label="Pay from" className="mt-3 grid grid-cols-2 gap-2">
              {SOURCES.map(({ id, name, balance, Icon }) => {
                const selected = source === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => choose(id)}
                    className={`choice rounded-xl border px-3 py-2.5 text-left ${id === "instant" ? "col-span-2 flex items-center justify-between" : ""} ${
                      selected ? "border-amber/80 bg-amber/10" : "border-line hover:border-faint hover:bg-white/[0.03]"
                    }`}
                  >
                    <span>
                      <span className="flex items-center gap-1.5 text-[14px]">
                        <Icon className={`size-3.5 transition-colors ${selected ? "text-amber" : "text-faint"}`} />
                        {name}
                      </span>
                      <span className="block text-[12px] text-muted">Bal. {balance} ZEC</span>
                    </span>
                    {id === "instant" && <span className="rounded-full bg-amber/15 px-2.5 py-1 text-[12px] text-amber">In seconds</span>}
                  </button>
                );
              })}
            </div>
            <p key={source} className="swap-in mt-3 px-1 text-[12px] leading-5 text-muted">
              {SOURCES.find(({ id }) => id === source)?.note}
            </p>
          </div>
        )}

        <div className="mt-auto flex gap-2.5">
          {running || done ? (
            <button type="button" disabled={running} onClick={reset} className={`btn ${done ? "btn-main" : "btn-wait"}`}>
              {done ? "Play it again" : "Paying"}
            </button>
          ) : phase === "rejected" ? (
            <button type="button" onClick={reset} className="btn btn-quiet">
              Rejected, nothing was sent. Ask again
            </button>
          ) : (
            <>
              <button type="button" onClick={() => setPhase("rejected")} className="btn btn-quiet">
                Reject
              </button>
              <button type="button" onClick={play} disabled={quoting} className="btn btn-main btn-invite">
                Pay with ZEC
              </button>
            </>
          )}
        </div>
      </section>

      <div className="absolute inset-x-0 top-full flex flex-col items-center" aria-live="polite">
        <span className="drop" data-state={done ? "done" : running ? "running" : "idle"} />
        <div className="site flex w-full items-center justify-between rounded-2xl border border-line bg-coal/90 px-4 py-3 text-[13px]" data-done={done}>
          <span>
            House blend, 250 g
            <span className="block text-[12px] text-muted">Only takes USDT on BNB Chain</span>
          </span>
          {done ? (
            <span key="paid" className="pop flex items-center gap-1.5 rounded-full bg-mint/15 px-3 py-1.5 text-mint">
              <Check className="size-3" /> Paid
            </span>
          ) : (
            <span className="rounded-full border border-line px-3 py-1.5 text-muted">2 USDT due</span>
          )}
        </div>
        <p className="mt-2 text-[12px] text-faint">Demo, sped up. No wallet, no money.</p>
      </div>
    </>
  );
}
