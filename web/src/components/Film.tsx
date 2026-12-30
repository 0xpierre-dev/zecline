"use client";

import { useEffect, useRef, useState } from "react";

// `at` is where each step starts in the video, in seconds.
const STEPS = [
  { at: 0, name: "USDT only", detail: "A €20 card, priced in USDT." },
  { at: 3.58, name: "Empty wallet", detail: "No USDT, so checkout stops." },
  { at: 6.2, name: "Noir reads the page", detail: "Address, network, amount." },
  { at: 12.62, name: "Pay with ZEC", detail: "Instant is already picked." },
  { at: 15.83, name: "Paid in 36 s", detail: "Played 7 times faster here." },
  { at: 23.23, name: "Card delivered", detail: "About a minute later." },
] as const;

const PHONE = "(max-width: 639px)";

/** The recorded purchase. It plays while it is on screen, has no sound, and the page tells its steps. */
export function Film() {
  const video = useRef<HTMLVideoElement>(null);
  const bars = useRef<(HTMLElement | null)[]>([]);
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(0);
  // Once paused by hand, it stays paused.
  const held = useRef(false);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    held.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sight = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) el.pause();
        else if (!held.current) void el.play().catch(() => {});
      },
      { threshold: 0.35 },
    );
    sight.observe(el);

    let frame = 0;
    const follow = () => {
      const time = el.currentTime;
      STEPS.forEach(({ at }, index) => {
        const end = STEPS[index + 1]?.at ?? (el.duration || at + 1);
        bars.current[index]?.style.setProperty("scale", `${Math.min(1, Math.max(0, (time - at) / (end - at)))} 1`);
      });
      setStep(Math.max(0, STEPS.findLastIndex(({ at }) => time >= at - 0.02)));
      cancelAnimationFrame(frame);
      if (!el.paused) frame = requestAnimationFrame(follow);
    };
    const events = ["play", "seeked", "loadedmetadata"] as const;
    events.forEach((name) => el.addEventListener(name, follow));

    // A turned or resized screen may need the other file. Both have the same timing.
    const phone = window.matchMedia(PHONE);
    const swap = () => {
      const { currentTime, paused } = el;
      el.load();
      el.currentTime = currentTime;
      if (!paused) void el.play().catch(() => {});
    };
    phone.addEventListener("change", swap);
    return () => {
      phone.removeEventListener("change", swap);
      sight.disconnect();
      cancelAnimationFrame(frame);
      events.forEach((name) => el.removeEventListener(name, follow));
    };
  }, []);

  const toggle = () => {
    const el = video.current;
    if (!el) return;
    held.current = !el.paused;
    if (el.paused) void el.play();
    else el.pause();
  };

  const goTo = (at: number) => {
    const el = video.current;
    if (!el) return;
    el.currentTime = at + 0.01;
    held.current = false;
    void el.play();
  };

  const enlarge = () => {
    // iPhones only know the prefixed call, and only on the video itself.
    const el = video.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (el?.requestFullscreen) void el.requestFullscreen().catch(() => {});
    else el?.webkitEnterFullscreen?.();
  };

  return (
    <div className="film">
      <div className="film-screen">
        <video
          ref={video}
          muted
          loop
          playsInline
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onClick={toggle}
          aria-label="Buying a gift card on Bitrefill with ZEC"
        >
          <source media={PHONE} src="/purchase-phone.mp4" type="video/mp4" />
          <source src="/purchase.mp4" type="video/mp4" />
        </video>
      </div>
      <div className="film-bar">
        <button type="button" className="film-icon" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>
          <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden>
            {playing ? <path d="M4 3h2.6v10H4zM9.4 3H12v10H9.4z" /> : <path d="M4.5 2.5v11L13 8z" />}
          </svg>
        </button>
        <ol className="film-steps">
          {STEPS.map(({ at, name, detail }, index) => (
            <li key={name}>
              <button type="button" onClick={() => goTo(at)} aria-current={index === step ? "step" : undefined}>
                <i>
                  <i
                    ref={(bar) => {
                      bars.current[index] = bar;
                    }}
                  />
                </i>
                <b>{name}</b>
                <span>{detail}</span>
              </button>
            </li>
          ))}
        </ol>
        <button type="button" className="film-icon" onClick={enlarge} aria-label="Full screen">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M6 2.5H2.5V6M10 2.5h3.5V6M6 13.5H2.5V10M10 13.5h3.5V10" />
          </svg>
        </button>
      </div>
      <p key={step} className="film-now swap-in" aria-hidden>
        <b>{STEPS[step].name}</b> {STEPS[step].detail}
      </p>
    </div>
  );
}
