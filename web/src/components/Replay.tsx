"use client";

import { useEffect, useRef, useState } from "react";
import { Bnb, Check, Near, Shield, Usdt, Zec } from "./Coins";
import { CoffeeBag } from "./Install";

// Two real payments. `faster` is how much the wait is sped up here.
const PAYMENTS = [
  { name: "Instant", from: "NEAR Confidential", Icon: Near, seconds: 33, faster: 5, most: "0.002242" },
  { name: "Shield", from: "Shielded balance", Icon: Shield, seconds: 175, faster: 25, most: null },
] as const;

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s) % 60).padStart(2, "0")}`;

/** A real payment, replayed. Nothing here talks to a wallet or a network. */
export function Replay() {
  const [index, setIndex] = useState(0);
  const [step, setStep] = useState<"shop" | "review" | "paying" | "paid">("shop");
  const [time, setTime] = useState(0);
  const frame = useRef(0);
  const wallet = useRef<HTMLElement>(null);
  const { name, from, Icon, seconds, faster, most } = PAYMENTS[index];

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const choose = (next: number) => {
    cancelAnimationFrame(frame.current);
    setIndex(next);
    setStep("shop");
    setTime(0);
  };

  // On a phone the wallet sits under the shop.
  const ask = () => {
    setStep("review");
    requestAnimationFrame(() => wallet.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  };

  const pay = () => {
    const started = performance.now();
    setStep("paying");
    const tick = (now: number) => {
      const elapsed = Math.max(0, ((now - started) / 1000) * faster);
      setTime(Math.min(elapsed, seconds));
      if (elapsed < seconds) frame.current = requestAnimationFrame(tick);
      else setStep("paid");
    };
    frame.current = requestAnimationFrame(tick);
  };

  const paying = step === "paying";
  const paid = step === "paid";
  const progress = time / seconds;
  const title = { shop: "Waiting for a request", review: "Pay with ZEC", paying: "Payment on its way", paid: "Payment delivered" }[step];

  return (
    <div className="counter">
      <div className="flex flex-wrap items-center justify-between gap-4 px-2 pb-4">
        <div className="film-tabs">
          {PAYMENTS.map((payment, i) => (
            <button key={payment.name} type="button" aria-pressed={i === index} onClick={() => choose(i)}>
              <payment.Icon className="size-5" /> {payment.name}
            </button>
          ))}
        </div>
        <p className="text-[14px] text-muted">
          {name} really took {seconds < 60 ? `${seconds} seconds` : "2 min 55 s"}, played {faster} times faster
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <section aria-label="The shop" className="counter-card md:order-2" data-lit={step === "shop" || paid}>
          <div className="flex gap-5">
            <CoffeeBag className="h-32 shrink-0" />
            <div>
              <p className="text-[14px] text-muted">Demo store</p>
              <h3 className="mt-1 font-display text-[28px] leading-tight">House Blend, 250 g</h3>
              <p className="mt-4 flex items-center gap-3 font-display text-[34px] leading-none">
                <span className="relative">
                  <Usdt className="size-9" />
                  <Bnb className="absolute -right-1.5 -bottom-1 size-[18px] rounded-full ring-[3px] ring-[#1c1a16]" />
                </span>
                2 <span className="text-[0.6em] text-muted">USDT</span>
              </p>
            </div>
          </div>
          {paid && <span className="stamp">Paid</span>}
          <button type="button" onClick={ask} disabled={step !== "shop"} className={`btn mt-7 flex-none md:mt-auto ${step === "shop" ? "btn-main btn-invite" : "btn-wait"}`}>
            {paid ? "Paid" : step === "shop" ? "Pay 2 USDT" : "Waiting for your payment"}
          </button>
        </section>

        <section ref={wallet} aria-label="Noir Wallet" className="counter-card" data-lit={step === "review" || paying} aria-live="polite">
          <p className="flex items-center gap-2 text-[14px] text-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/noir.png" alt="" width={20} height={19} className="brightness-135" /> Noir Wallet
          </p>
          <h3 className="mt-1 font-display text-[28px] leading-tight">{title}</h3>
          {step === "shop" ? (
            <p className="mt-2 text-[15px] leading-relaxed text-muted">It holds ZEC and not enough USDT. Press Pay in the shop.</p>
          ) : (
            <dl key={name} className="swap-in mt-3 text-[14.5px]">
              {[
                ...(most ? [["You pay at most", <Zec key="zec" className="size-5" />, `${most} ZEC`] as const] : []),
                ["Site receives", <Usdt key="usdt" className="size-5" />, "2 USDT"] as const,
                ["From", <Icon key="from" className="size-5" />, from] as const,
              ].map(([label, icon, value]) => (
                <div key={label} className="flex items-center justify-between border-t border-white/[0.07] py-2.5">
                  <dt className="text-muted">{label}</dt>
                  <dd className="flex items-center gap-2 tabular-nums">{icon} {value}</dd>
                </div>
              ))}
            </dl>
          )}
          <button
            type="button"
            onClick={paid ? () => choose(index) : pay}
            disabled={step === "shop" || paying}
            className={`btn mt-7 flex-none md:mt-auto ${step === "review" ? "btn-main btn-invite" : paid ? "btn-quiet" : "btn-wait"}`}
          >
            {paying ? "Paying" : paid ? "Play it again" : "Pay with ZEC"}
          </button>
        </section>
      </div>

      <div className="flex items-center gap-3 px-3 pt-6 pb-2 sm:gap-5 sm:px-6">
        <Zec className="size-11 shrink-0 sm:size-14" />
        <div className="relative h-0.5 flex-1">
          <span className={`dashes absolute inset-0 ${paying ? "dashes-moving opacity-35" : paid ? "opacity-0" : "opacity-50"}`} />
          {(paying || paid) && <span className="route-fill absolute inset-y-0 left-0 rounded-full" style={{ width: `${Math.min(1, progress * 2) * 100}%` }} data-done={paid} />}
        </div>
        <p className="w-[5.5rem] text-center font-display text-[42px] leading-none tabular-nums sm:w-[7rem] sm:text-[54px]">{clock(time)}</p>
        <div className="relative h-0.5 flex-1">
          <span className={`dashes absolute inset-0 ${paying ? "dashes-moving opacity-35" : paid ? "opacity-0" : "opacity-50"}`} />
          {(paying || paid) && <span className="route-fill absolute inset-y-0 left-0 rounded-full" style={{ width: `${Math.max(0, progress * 2 - 1) * 100}%` }} data-done={paid} />}
        </div>
        <span className="relative shrink-0">
          {paid && <span className="burst" />}
          <Usdt className="size-11 sm:size-14" />
          {paid && (
            <span className="pop absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full bg-mint text-night ring-4 ring-[#151412]">
              <Check className="size-3.5" />
            </span>
          )}
        </span>
      </div>
    </div>
  );
}
