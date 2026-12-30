"use client";

import { useEffect, useRef, useState } from "react";

/** The recorded purchase. It plays on its own while it is on screen, and has no sound. */
export function Film() {
  const video = useRef<HTMLVideoElement>(null);
  const bar = useRef<HTMLInputElement>(null);
  const [playing, setPlaying] = useState(false);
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
      { threshold: 0.45 },
    );
    sight.observe(el);

    let frame = 0;
    const follow = () => {
      if (bar.current && el.duration) {
        const share = el.currentTime / el.duration;
        bar.current.value = String(share);
        bar.current.style.setProperty("--share", `${share * 100}%`);
      }
      if (!el.paused) frame = requestAnimationFrame(follow);
    };
    const events = ["play", "seeked", "loadedmetadata"] as const;
    events.forEach((name) => el.addEventListener(name, follow));
    return () => {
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

  const enlarge = () => {
    // iPhones only know the prefixed call, and only on the video itself.
    const el = video.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (el?.requestFullscreen) void el.requestFullscreen().catch(() => {});
    else el?.webkitEnterFullscreen?.();
  };

  return (
    <div className="film" data-playing={playing}>
      <video
        ref={video}
        src="/pay-with-zec.mp4"
        poster="/pay-with-zec.jpg"
        width={1920}
        height={1080}
        muted
        loop
        playsInline
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onClick={toggle}
        aria-label="Buying a gift card on Bitrefill with ZEC"
      />
      <div className="film-bar">
        <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>
          <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden>
            {playing ? <path d="M4 3h2.600v10H4zM9.400 3H12v10H9.400z" /> : <path d="M4.500 2.500v11L13 8z" />}
          </svg>
        </button>
        <input
          ref={bar}
          type="range"
          min={0}
          max={1}
          step="any"
          defaultValue={0}
          aria-label="Position in the video"
          onChange={(event) => {
            const el = video.current;
            if (el?.duration) el.currentTime = Number(event.target.value) * el.duration;
          }}
        />
        <button type="button" onClick={enlarge} aria-label="Full screen">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M6 2.500H2.500V6M10 2.500h3.500V6M6 13.500H2.500V10M10 13.500h3.500V10" />
          </svg>
        </button>
      </div>
    </div>
  );
}
