import type { ReactNode } from "react";
import { GiftCard } from "./Coins";

type Props = { className?: string };

function Card({ id, from, to, className, children }: Props & { id: string; from: string; to: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 60 40" className={className} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
      </defs>
      <rect width="60" height="40" rx="7" fill={`url(#${id})`} />
      <g transform="translate(18 8)" fill="none" stroke="#0c0b0a" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </g>
    </svg>
  );
}

const Hotel = (props: Props) => (
  <Card id="hotel" from="#c9c4fb" to="#f6c9de" {...props}>
    <path d="M2 5v15M2 16h20v4M22 16v-3a4 4 0 0 0-4-4h-7v7" />
    <circle cx="6.500" cy="11.500" r="2" />
  </Card>
);

const Plane = (props: Props) => (
  <Card id="plane" from="#b9dcfb" to="#c4f0ea" {...props}>
    <path d="M21.500 2.500 2 10l7.500 3.500L13 21.500zM9.500 13.500l5-5" />
  </Card>
);

const Spark = (props: Props) => (
  <Card id="spark" from="#f9e2b0" to="#f7bfa6" {...props}>
    <path d="M10 4c1 5 3 7 8 8-5 1-7 3-8 8-1-5-3-7-8-8 5-1 7-3 8-8zM19 2v5M16.500 4.500h5" />
  </Card>
);

const Lock = (props: Props) => (
  <Card id="lock" from="#b7ecd0" to="#d9efb0" {...props}>
    <path d="M12 2.500 20 5.500v6c0 4.700-3.300 8-8 10-4.700-2-8-5.300-8-10v-6zM8.500 12l2.500 2.500 4.500-5" />
  </Card>
);

const Domain = (props: Props) => (
  <Card id="domain" from="#c4f0ea" to="#b9c9fb" {...props}>
    <circle cx="12" cy="12" r="9.500" />
    <path d="M2.500 12h19M12 2.500c5 5.500 5 13.500 0 19M12 2.500c-5 5.500-5 13.500 0 19" />
  </Card>
);

/** What the demo buys, one after the other. The gift card is the real purchase, at its real price. */
export const GOODS = [
  { name: "€20 gift card", usd: 22.28, Art: GiftCard },
  { name: "Hotel night", usd: 84, Art: Hotel },
  { name: "Plane ticket", usd: 129, Art: Plane },
  { name: "AI credits", usd: 25, Art: Spark },
  { name: "VPN, one year", usd: 59, Art: Lock },
  { name: "Domain name", usd: 12, Art: Domain },
] as const;
