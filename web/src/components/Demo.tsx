"use client";

import { type CSSProperties, type PointerEvent, useEffect, useRef, useState } from "react";
import { Bnb, Check, Eye, Near, Shield, Usdc, Usdt, Zec } from "./Coins";
import { GOODS } from "./Goods";
import { Live, Rate } from "./Live";
import { Reel } from "./Reel";

type Source = "instant" | "shielded" | "transparent";
type Phase = "review" | "sending" | "confirming" | "swapping" | "delivered";

// `ms` is how long a phase lasts here, `s` how long it stands for.
const TIMELINE: Record<Source, readonly { phase: Phase; ms: number; s: number }[]> = {
  instant: [
    { phase: "sending", ms: 600, s: 1 },
    { phase: "swapping", ms: 2800, s: 29 },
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

export const TOKENS = [
  { name: "USDT", Coin: Usdt },
  { name: "USDC", Coin: Usdc },
  { name: "BNB", Coin: Bnb },
];

// Each good is asked for in the next token.
export const STEPS = GOODS.length;
const AMOUNTS = GOODS.map(({ name, usd }, n) => {
  const token = TOKENS[n % TOKENS.length].name;
  return <span key={name}>{token === "BNB" ? <Live of="bnb" usd={usd} /> : usd.toFixed(2)} {token}</span>;
});

const SOURCES = [
  { id: "instant", name: "Instant", detail: "NEAR Confidential", time: "About 30 s", Icon: Near },
  { id: "shielded", name: "Shield", detail: "Zcash Shield", time: "2 to 3 min", Icon: Shield },
  { id: "transparent", name: "Transparent", detail: "Public", time: "2 to 3 min", Icon: Eye },
] as const;

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, "0")}`;

function Route({ step, running, done, progress, dim }: { step: number; running: boolean; done: boolean; progress: number; dim: boolean }) {
  return (
    <div className="flex items-start">
      <p className="w-[6.75rem] shrink-0 text-center">
        <Zec className="mx-auto size-16" />
        <b className={`mt-3 block text-[17px] font-medium whitespace-nowrap tabular-nums transition-opacity duration-200 ${dim ? "opacity-30" : ""}`}><Live of="zec" usd={GOODS[step].usd} /> ZEC</b>
        <span className="mt-0.5 block h-4 text-[11.5px] leading-4 whitespace-nowrap text-faint"><Rate /></span>
      </p>
      <div className="relative mt-[31px] h-0.5 flex-1">
        <span className={`dashes absolute inset-0 ${running ? "dashes-moving opacity-35" : done ? "opacity-0" : "opacity-60"}`} />
        {(running || done) && <span className="route-fill absolute inset-y-0 left-0 rounded-full" style={{ width: `${progress * 100}%` }} data-done={done} />}
        {running && [0, 1, 2].map((n) => <span key={n} className="mote" style={{ "--n": n } as CSSProperties} />)}
      </div>
      <p className="w-[6.75rem] shrink-0 text-center">
        <span className="relative mx-auto block size-16">
          {done && <span className="burst" />}
          <Reel index={step % TOKENS.length} items={TOKENS.map(({ name, Coin }) => <Coin key={name} className="block size-16" />)} />
          {done && (
            <span className="pop absolute -right-0.5 -bottom-0.5 grid size-6 place-items-center rounded-full bg-mint text-night ring-4 ring-[#15130f]">
              <Check className="size-3.5" />
            </span>
          )}
        </span>
        <b className="mt-3 block text-[17px] font-medium whitespace-nowrap">
          <Reel index={step} items={AMOUNTS} className="justify-items-center leading-[1.5]!" />
        </b>
      </p>
    </div>
  );
}

/** The wallet window, played back in the page. Nothing here talks to a wallet or a network. */
export function Demo({ step, onProgress }: { step: number; onProgress: (progress: number) => void }) {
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
        className="window window-in relative flex h-[29.25rem] flex-col [@media(max-height:700px)]:h-[28.25rem] rounded-[26px] p-4 min-[360px]:p-5"
        data-done={done}
      >
        <header className="flex items-center justify-between">
          <h2 className="text-[17px] font-medium" aria-live="polite">
            {done ? "Payment delivered" : running ? "Payment on its way" : "Pay with ZEC"}
          </h2>
          <span className="rounded-full border border-line px-2.5 py-1 text-[11px] text-faint">Demo</span>
        </header>

        <div className="mt-6 [@media(max-height:700px)]:mt-4">
          <Route step={step} running={running} done={done} progress={time / total} dim={quoting} />
        </div>

        {running || done ? (
          <div key="progress" className="swap-in mt-8">
            <p className="text-center font-display text-[56px] leading-none tabular-nums">{clock(time)}</p>
            <ol className="mt-6 flex justify-center gap-5">
              {timeline.map((step, index) => {
                const state = index < reached ? "done" : index === reached ? "now" : "next";
                const label = step.phase === "sending" ? "Sent" : step.phase === "confirming" ? "Confirmed" : "Paid";
                return (
                  <li key={step.phase} className={`flex items-center gap-2 text-[13px] transition-colors ${state === "next" ? "text-faint" : ""}`}>
                    <span
                      className={`grid size-[18px] shrink-0 place-items-center rounded-full ${
                        state === "done" ? "pop bg-mint/15 text-mint" : state === "now" ? "spinner" : "border border-line"
                      }`}
                    >
                      {state === "done" && <Check className="size-2.5" />}
                    </span>
                    {label}
                  </li>
                );
              })}
            </ol>
          </div>
        ) : (
          <div key="review" role="radiogroup" aria-label="Pay from" className="mt-6 grid gap-1.5 [@media(max-height:700px)]:mt-4">
            {SOURCES.map(({ id, name, detail, time: takes, Icon }) => {
              const selected = source === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => choose(id)}
                  className={`choice flex h-[50px] items-center gap-3 rounded-xl border px-3 text-left ${
                    selected ? "border-amber/70 bg-amber/10" : "border-transparent bg-white/[0.04] hover:bg-white/[0.07]"
                  }`}
                >
                  <Icon className={id === "instant" ? "size-6 shrink-0" : `size-6 shrink-0 p-[3px] transition-colors ${selected ? "text-amber" : "text-muted"}`} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] leading-tight">{name}</span>
                    <span className="mt-0.5 block truncate text-[11.5px] leading-tight text-muted">{detail}</span>
                  </span>
                  <span className={`text-[13px] whitespace-nowrap tabular-nums ${selected ? "text-amber" : "text-muted"}`}>{takes}</span>
                </button>
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={done ? reset : play}
          disabled={running || quoting}
          className={`btn mt-auto flex-none ${running ? "btn-wait" : done ? "btn-quiet" : "btn-main btn-invite"}`}
        >
          {running ? "Paying" : done ? "Play it again" : "Pay with ZEC"}
        </button>
      </section>

      <div className="absolute inset-x-0 top-full flex flex-col items-center" aria-live={running || done ? "polite" : "off"}>
        <span className="drop" data-state={done ? "done" : running ? "running" : "idle"} />
        <div className="site flex w-full items-center gap-3 rounded-2xl border border-line bg-coal/90 p-3 text-[14px]" data-done={done}>
          <Reel index={step} items={GOODS.map(({ name, Art }) => <Art key={name} className="goods block h-9 max-[359px]:h-7" />)} className="shrink-0 [clip-path:inset(-1px)]" />
          <span className="flex-1 whitespace-nowrap">
            <Reel index={step} items={GOODS.map(({ name }) => name)} className="justify-items-start leading-[1.5]!" />
          </span>
          {done ? (
            <span key="paid" className="pop flex items-center gap-1.5 rounded-full bg-mint/15 px-3 py-1.5 text-[13px] text-mint">
              <Check className="size-3" /> Paid
            </span>
          ) : (
            <span className="flex items-center gap-1 pr-2 text-[13px] text-muted">
              <Reel index={step} items={AMOUNTS} className="justify-items-end leading-[1.5]!" /> <span className="max-[359px]:hidden">due</span>
            </span>
          )}
        </div>
      </div>
    </>
  );
}
