"use client";

import { useEffect, useRef } from "react";

const LIGHTS = 8000;
const TILT = 0.5;
// Leans the globe on its side, which keeps the pole out of the picture.
const LEAN = 1.05;
// A payment comes down the line every few seconds and spreads over the ground.
const BEAT = 4.6;
const FALL = 0.9;
// From the edge of the globe to the bottom of the drawing, as in globals.css.
const GROUND = 348;

type Spot = { lat: number; lon: number; size: number; phase: number };
type Hop = { from: Spot; to: Spot; born: number; life: number };

/** Night side of the globe, seen from above its edge: payments land on it and the cities they reach light up. */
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
    let beam = 0;
    const stars = Array.from({ length: 150 }, () => ({ x: random(), y: random() ** 1.5, size: 0.4 + random() * 0.8, phase: random() * 6.28 }));
    const pointer = { x: 0, eased: 0 };
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio, 2);
      w = el.clientWidth;
      h = el.clientHeight;
      el.width = w * ratio;
      el.height = h * ratio;
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      radius = Math.max(w * 0.95, 820);
      top = h - GROUND;
      const button = el.closest("section")?.querySelector("[data-beam]");
      beam = button ? button.getBoundingClientRect().bottom - el.getBoundingClientRect().top + 14 : top - 60;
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
      pointer.eased += (pointer.x - pointer.eased) * 0.04;
      const turn = t * 0.012 + pointer.eased * 0.05;
      pen.clearRect(0, 0, w, h);
      pen.globalCompositeOperation = "lighter";

      for (const star of stars) {
        pen.fillStyle = `rgb(239 226 200 / ${0.16 + 0.16 * Math.sin(t * 0.9 + star.phase)})`;
        pen.beginPath();
        pen.arc(star.x * w - pointer.eased * 8, star.y * top, star.size, 0, 6.29);
        pen.fill();
      }

      // How far the last payment has spread, as an angle on the globe, and how strong it still is.
      const beat = still ? FALL + 0.7 : t % BEAT;
      const reach = Math.max(0, beat - FALL) * 0.2;
      const force = beat < FALL ? 0 : Math.max(0, 1 - (beat - FALL) / (BEAT - FALL)) ** 1.4;
      // The payment lands just in front of the edge.
      const LAND = 0.09;
      const touch = { up: Math.cos(LAND), near: Math.sin(LAND) };

      const from = Math.min(beam, top - 26);
      const land = top + radius - touch.up * radius;
      const line = pen.createLinearGradient(0, from, 0, land);
      line.addColorStop(0, "rgb(240 179 64 / 0)");
      line.addColorStop(1, `rgb(255 214 130 / ${0.35 + 0.4 * force})`);
      pen.fillStyle = line;
      pen.fillRect(w / 2 - 0.75, from, 1.5, land - from);
      if (beat < FALL) {
        const y = from + (land - from) * (beat / FALL) ** 2;
        const spark = pen.createRadialGradient(w / 2, y, 0, w / 2, y, 15);
        spark.addColorStop(0, "rgb(255 244 214 / 1)");
        spark.addColorStop(0.25, "rgb(255 205 110 / 0.7)");
        spark.addColorStop(1, "rgb(240 179 64 / 0)");
        pen.fillStyle = spark;
        pen.fillRect(w / 2 - 15, y - 15, 30, 30);
      } else {
        const size = 60 + 70 * (1 - force);
        const flash = pen.createRadialGradient(w / 2, land, 0, w / 2, land, size);
        flash.addColorStop(0, `rgb(255 236 190 / ${0.75 * force ** 2})`);
        flash.addColorStop(1, "rgb(240 179 64 / 0)");
        pen.fillStyle = flash;
        pen.save();
        pen.translate(0, land);
        pen.scale(1, 0.3);
        pen.translate(0, -land);
        pen.fillRect(w / 2 - size, land - size, size * 2, size * 2);
        pen.restore();
      }
      for (const [lag, strength] of [[0, 0.9], [0.045, 0.45], [0.09, 0.2]] as const) {
        const angle = reach - lag;
        if (angle <= 0) continue;
        // A circle on the globe around the landing point, going from gold to green.
        const mix = Math.min(1, reach / 0.45);
        pen.lineWidth = 1.6;
        let last: { x: number; y: number } | null = null;
        for (let n = 0; n <= 90; n++) {
          const a = (n / 90) * Math.PI * 2;
          const out = Math.sin(angle) * Math.cos(a);
          const near = Math.cos(angle) * touch.near + out * touch.up;
          const up = Math.cos(angle) * touch.up - out * touch.near;
          const next = near > 0 ? { x: w / 2 + Math.sin(angle) * Math.sin(a) * radius, y: top + radius - up * radius } : null;
          if (last && next) {
            const edge = 1 - Math.min(1, Math.abs(next.x - w / 2) / (w * 0.52));
            pen.strokeStyle = `rgb(${240 - 129 * mix} ${179 + 45 * mix} ${64 + 112 * mix} / ${strength * force * edge * Math.min(1, near * 9)})`;
            pen.beginPath();
            pen.moveTo(last.x, last.y);
            pen.lineTo(next.x, next.y);
            pen.stroke();
          }
          last = next;
        }
      }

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
        // A city flares up as the wave goes over it.
        const sx = (at.x - w / 2) / radius;
        const sy = (top + radius - at.y) / radius;
        const away = Math.acos(Math.min(1, Math.max(-1, sy * touch.up + at.near * touch.near)));
        const hit = force * Math.exp(-(((Math.abs(sx) > 1 ? 9 : away) - reach) ** 2) / 0.0016);
        const glow = Math.min(1, edge * side * (0.5 + 0.3 * Math.sin(t * 0.8 + spot.phase) + 1.6 * hit));
        if (glow <= 0.01) continue;
        pen.fillStyle = hit > 0.35 ? `rgb(200 240 190 / ${glow})` : `rgb(255 205 115 / ${glow})`;
        pen.beginPath();
        pen.arc(at.x, at.y, spot.size * (1 + 0.9 * hit), 0, 6.29);
        pen.fill();
        if (side > 0.25 && at.near > 0.12 && at.y < h - 76) seen.push({ spot, x: at.x });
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
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType === "mouse") pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointer);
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
