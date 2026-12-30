"use client";

import { useEffect, useRef } from "react";

const LIGHTS = 8000;
const TILT = 0.5;
// Leans the globe on its side, which keeps the pole out of the picture.
const LEAN = 1.05;

type Spot = { lat: number; lon: number; size: number; phase: number };
type Hop = { from: Spot; to: Spot; born: number; life: number };

/** Night side of the globe, seen from above its edge: city lights drift by and payments hop between them. */
export function Horizon() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    const pen = el?.getContext("2d");
    if (!el || !pen) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let seed = 11;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    // Lights gather around a few hundred towns.
    const towns = Array.from({ length: 900 }, () => ({ lat: Math.asin(random() * 2 - 1), lon: random() * Math.PI * 2 }));
    const spots: Spot[] = Array.from({ length: LIGHTS }, () => {
      const town = towns[Math.floor(random() * towns.length)];
      const spread = 0.012 + 0.09 * random() ** 2;
      return {
        lat: town.lat + (random() - 0.5) * spread,
        lon: town.lon + ((random() - 0.5) * spread) / Math.max(Math.cos(town.lat), 0.2),
        size: 0.55 + 1.2 * random() ** 4,
        phase: random() * 6.28,
      };
    });

    let w = 0;
    let h = 0;
    let radius = 0;
    let top = 0;
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio, 2);
      w = el.clientWidth;
      h = el.clientHeight;
      el.width = w * ratio;
      el.height = h * ratio;
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      radius = Math.max(w * 0.95, 820);
      top = h * 0.36;
    };

    // Where a place shows on screen, or null on the far side.
    const place = (lat: number, lon: number, turn: number) => {
      const x = Math.cos(lat) * Math.sin(lon + turn);
      const y = Math.sin(lat);
      const z = Math.cos(lat) * Math.cos(lon + turn);
      const side = x * Math.cos(LEAN) - y * Math.sin(LEAN);
      const rise = x * Math.sin(LEAN) + y * Math.cos(LEAN);
      const up = rise * Math.cos(TILT) - z * Math.sin(TILT);
      const near = rise * Math.sin(TILT) + z * Math.cos(TILT);
      return near < 0 ? null : { x: w / 2 + side * radius, y: top + radius - up * radius, near };
    };

    const hops: Hop[] = [];
    const draw = (now: number) => {
      const t = now / 1000;
      const turn = t * 0.012;
      pen.clearRect(0, 0, w, h);
      pen.globalCompositeOperation = "lighter";

      // The same faint grid as on the globe at the top of the page.
      pen.lineWidth = 1;
      const trace = (at: (n: number) => ReturnType<typeof place>) => {
        let last: ReturnType<typeof place> = null;
        for (let n = 0; n <= 72; n++) {
          const next = at(n / 72);
          if (last && next && next.y < h) {
            const side = 1 - Math.min(1, Math.abs(next.x - w / 2) / (w * 0.6));
            pen.strokeStyle = `rgb(239 226 200 / ${0.11 * side * Math.min(1, next.near * 4)})`;
            pen.beginPath();
            pen.moveTo(last.x, last.y);
            pen.lineTo(next.x, next.y);
            pen.stroke();
          }
          last = next;
        }
      };
      for (let n = 0; n < 36; n++) trace((k) => place((k - 0.5) * Math.PI, (n * Math.PI) / 18, turn));
      for (let n = -8; n <= 8; n++) trace((k) => place((n * Math.PI) / 18, k * Math.PI * 2, turn));

      const seen: { spot: Spot; x: number }[] = [];
      for (const spot of spots) {
        const at = place(spot.lat, spot.lon, turn);
        if (!at || at.y > h + 4 || at.x < -4 || at.x > w + 4) continue;
        const edge = Math.min(1, at.near * 5);
        const side = 1 - Math.min(1, Math.abs(at.x - w / 2) / (w * 0.56));
        const glow = edge * side * (0.55 + 0.35 * Math.sin(t * 0.8 + spot.phase));
        if (glow <= 0.01) continue;
        pen.fillStyle = `rgb(255 205 115 / ${glow})`;
        pen.beginPath();
        pen.arc(at.x, at.y, spot.size, 0, 6.29);
        pen.fill();
        if (side > 0.25 && at.near > 0.12 && at.y < h * 0.86) seen.push({ spot, x: at.x });
      }

      if (hops.length < 5 && seen.length > 8 && Math.random() < 0.03) {
        const a = seen[Math.floor(Math.random() * seen.length)];
        const b = seen[Math.floor(Math.random() * seen.length)];
        const gap = Math.abs(a.x - b.x);
        if (gap > w * 0.08 && gap < w * 0.35) hops.push({ from: a.spot, to: b.spot, born: t, life: 2.6 + Math.random() * 1.4 });
      }
      for (let n = hops.length - 1; n >= 0; n--) {
        const { from, to, born, life } = hops[n];
        const age = (t - born) / life;
        const a = place(from.lat, from.lon, turn);
        const b = place(to.lat, to.lon, turn);
        if (age >= 1 || !a || !b) {
          hops.splice(n, 1);
          continue;
        }
        const lift = Math.abs(a.x - b.x) * 0.42;
        const point = (k: number) => ({
          x: (1 - k) ** 2 * a.x + 2 * (1 - k) * k * ((a.x + b.x) / 2) + k * k * b.x,
          y: (1 - k) ** 2 * a.y + 2 * (1 - k) * k * (Math.min(a.y, b.y) - lift) + k * k * b.y,
        });
        const head = Math.min(1, age / 0.62);
        const tail = Math.max(0, age / 0.62 - 0.45);
        const fade = Math.min(1, (1 - age) * 4);
        pen.lineWidth = 1.4;
        for (let k = tail; k < head; k += 0.03) {
          const p = point(k);
          const q = point(Math.min(k + 0.03, head));
          pen.strokeStyle = `rgb(240 179 64 / ${(0.75 * fade * (k - tail)) / Math.max(head - tail, 0.01)})`;
          pen.beginPath();
          pen.moveTo(p.x, p.y);
          pen.lineTo(q.x, q.y);
          pen.stroke();
        }
        // It lands in green, like a payment that went through.
        if (head === 1) {
          const ring = (age - 0.62) / 0.38;
          pen.strokeStyle = `rgb(111 224 176 / ${0.8 * (1 - ring)})`;
          pen.beginPath();
          pen.arc(b.x, b.y, 2 + ring * 13, 0, 6.29);
          pen.stroke();
        }
      }
    };

    let frame = 0;
    let shown = false;
    const loop = (now: number) => {
      draw(now);
      frame = requestAnimationFrame(loop);
    };
    const play = () => {
      cancelAnimationFrame(frame);
      if (shown && !still && !document.hidden) frame = requestAnimationFrame(loop);
    };
    const observer = new ResizeObserver(() => {
      resize();
      draw(performance.now());
    });
    observer.observe(el);
    const sight = new IntersectionObserver(([entry]) => {
      shown = entry.isIntersecting;
      play();
    });
    sight.observe(el);
    document.addEventListener("visibilitychange", play);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      sight.disconnect();
      document.removeEventListener("visibilitychange", play);
    };
  }, []);

  return (
    <div aria-hidden className="horizon">
      <span className="horizon-air" />
      <span className="horizon-ground" />
      <canvas ref={canvas} className="absolute inset-0 size-full" />
      <span className="horizon-rim" />
    </div>
  );
}
