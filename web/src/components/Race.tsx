"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { Eye, Near, Shield } from "./Coins";

// The track is four minutes long. `from` and `to` are the usual arrival times, in seconds.
const LENGTH = 240;
const LANES = [
  { name: "Instant", Icon: Near, from: 30, to: 30, time: "Around 30 seconds", what: "From a private balance on NEAR. Our fastest took 16 seconds.", seen: "It did not show in the NEAR explorer. NEAR sees it." },
  { name: "Shield", Icon: Shield, from: 110, to: 180, time: "2 to 3 minutes", what: "From your shielded ZEC", seen: "Your usual address does not show. The amount does." },
  { name: "Transparent", Icon: Eye, from: 110, to: 180, time: "2 to 3 minutes", what: "From your transparent ZEC", seen: "Your address and the amount are public." },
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
        {LANES.map(({ name, Icon, from, to, time, what, seen }, lane) => (
          <div key={name} className="grid gap-x-10 gap-y-4 border-t border-line py-7 lg:grid-cols-[17rem_1fr]">
            <div>
              <h3 className="flex items-center gap-2.5 text-[20px]">
                <Icon className={lane === 0 ? "size-7" : "m-1 size-5 text-faint"} />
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
                {time} <span className="text-[13px] text-faint">{seen}</span>
              </p>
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
