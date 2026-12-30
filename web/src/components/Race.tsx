"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { Bolt, Eye, Shield } from "./Coins";

// The track is four minutes long. `from` and `to` are the usual arrival times, in seconds.
const LENGTH = 240;
const LANES = [
  {
    name: "Instant",
    Icon: Bolt,
    from: 33,
    to: 33,
    time: "Under a minute",
    basis: "33 seconds in our first payment",
    what: "ZEC you already hold in NEAR Confidential, one of the private balances in Noir Wallet.",
    seen: "No Zcash transaction when you pay.",
  },
  {
    name: "Shielded",
    Icon: Shield,
    from: 120,
    to: 240,
    time: "2 to 4 minutes",
    basis: "Mostly waiting for a Zcash block",
    what: "Your shielded Zcash balance.",
    seen: "Your Zcash address stays hidden. The amount that leaves the pool is visible.",
  },
  {
    name: "Transparent",
    Icon: Eye,
    from: 120,
    to: 240,
    time: "2 to 4 minutes",
    basis: "Mostly waiting for a Zcash block",
    what: "Your transparent Zcash address.",
    seen: "Your address and the amount are public.",
  },
] as const;

export function Race() {
  const [run, setRun] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!box.current) return;
    const sight = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setRun(1);
        sight.disconnect();
      },
      { threshold: 0.35 },
    );
    sight.observe(box.current);
    return () => sight.disconnect();
  }, []);

  return (
    <div ref={box}>
      <div key={run} data-run={run > 0} className="race mt-14">
        <div aria-hidden className="mb-3 hidden gap-x-10 lg:grid lg:grid-cols-[17rem_1fr]">
          <div className="col-start-2 flex justify-between text-[12px] text-faint tabular-nums">
            {[0, 1, 2, 3, 4].map((minute) => (
              <span key={minute}>{minute === 0 ? "0" : `${minute} min`}</span>
            ))}
          </div>
        </div>
        {LANES.map(({ name, Icon, from, to, time, basis, what, seen }, lane) => (
          <div key={name} className="grid gap-x-10 gap-y-4 border-t border-line py-7 lg:grid-cols-[17rem_1fr]">
            <div>
              <h3 className="flex items-center gap-2.5 text-[20px]">
                <Icon className={`size-5 ${lane === 0 ? "text-amber" : "text-faint"}`} />
                {name}
              </h3>
              <p className="mt-2 text-[14px] leading-relaxed text-muted">{what}</p>
            </div>
            <div className="lg:pt-1.5">
              <div className="relative h-2 rounded-full bg-white/[0.05]">
                <span
                  className="lane absolute inset-y-0 left-0 rounded-full"
                  style={{ width: `${(from / LENGTH) * 100}%`, "--time": `${(from / LENGTH) * 6}s` } as CSSProperties}
                  data-first={lane === 0}
                />
                {to > from && (
                  <span
                    className="lane-range absolute inset-y-0 rounded-r-full"
                    style={{ left: `${(from / LENGTH) * 100}%`, width: `${((to - from) / LENGTH) * 100}%`, "--wait": `${(from / LENGTH) * 6}s` } as CSSProperties}
                  />
                )}
              </div>
              <p className="mt-3 flex flex-wrap items-baseline justify-between gap-x-6 text-[16px]">
                {time} <span className="text-[13px] text-faint">{basis}</span>
              </p>
              <p className="mt-1 text-[14px] text-muted">{seen}</p>
            </div>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => setRun((n) => n + 1)} className="link text-[14px] text-muted">
        Run it again
      </button>
    </div>
  );
}
