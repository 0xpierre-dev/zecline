import type { ReactNode } from "react";

/** Shows one item at a time: the next one pushes the last one out, so two never overlap. */
export function Reel({ index, items, className = "" }: { index: number; items: readonly ReactNode[]; className?: string }) {
  return (
    <span className={`reel ${className}`}>
      {items.map((item, n) => (
        <span key={n} data-at={n === index ? "now" : (n + 1) % items.length === index ? "before" : "after"} aria-hidden={n !== index}>
          {item}
        </span>
      ))}
    </span>
  );
}
