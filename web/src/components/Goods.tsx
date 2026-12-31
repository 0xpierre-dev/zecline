import type { ReactNode } from "react";
import { GiftCard } from "./Coins";

type Props = { className?: string };

function Thing({ className, children }: Props & { children: ReactNode }) {
  return (
    <svg viewBox="0 0 60 40" className={className} aria-hidden fontFamily="inherit" fontWeight="600">
      {children}
    </svg>
  );
}

const KeyCard = (props: Props) => (
  <Thing {...props}>
    <rect width="60" height="40" rx="5" fill="#1d4238" />
    <path d="M0 27h60v8a5 5 0 0 1-5 5H5a5 5 0 0 1-5-5z" fill="#d9b36c" />
    <rect x="25" y="4" width="10" height="3" rx="1.500" fill="#0c0b0a" />
    <text x="30" y="21.500" fontSize="11" textAnchor="middle" letterSpacing="0.8" fill="#f1e6cd">204</text>
    <path d="M7 33.500h13" stroke="#1d4238" strokeWidth="1.600" />
    <path d="m50 30.500 3.500 3-3.500 3" fill="none" stroke="#1d4238" strokeWidth="1.600" />
  </Thing>
);

const BoardingPass = (props: Props) => (
  <Thing {...props}>
    <path d="M4 0h35.500a3 3 0 0 0 6 0H56a4 4 0 0 1 4 4v32a4 4 0 0 1-4 4H45.500a3 3 0 0 0-6 0H4a4 4 0 0 1-4-4V4a4 4 0 0 1 4-4z" fill="#f4eee1" />
    <path d="M4 0h35.500a3 3 0 0 0 6 0H56a4 4 0 0 1 4 4v5H0V4a4 4 0 0 1 4-4z" fill="#d8472b" />
    <path d="M42.500 12v23" stroke="#0c0b0a" strokeOpacity="0.4" strokeDasharray="1.600 1.800" />
    <text x="4.500" y="21.500" fontSize="9" fill="#1a1613">CDG</text>
    <text x="22" y="33.500" fontSize="9" fill="#1a1613">LIS</text>
    <path d="M6 29.500h11m-3-2.600 3 2.600-3 2.600" fill="none" stroke="#d8472b" strokeWidth="1.500" />
    <path d="M47.500 14v20M50 14v20M54.500 14v20" stroke="#1a1613" strokeWidth="1.300" />
    <path d="M52.200 14v20M56.500 14v20" stroke="#1a1613" strokeWidth="0.700" />
  </Thing>
);

const Chat = (props: Props) => (
  <Thing {...props}>
    <rect width="60" height="40" rx="5" fill="#ece4d6" />
    <rect x="24" y="5" width="31" height="11" rx="5.500" fill="#c9653b" />
    <path d="M30 10.500h19" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    <path d="M6 22.500h33M6 28h40M6 33.500h17" stroke="#2a2520" strokeWidth="2" strokeLinecap="round" />
    <path d="M28 30.600v5.800" stroke="#c9653b" strokeWidth="2.400" />
  </Thing>
);

const Switch = (props: Props) => (
  <Thing {...props}>
    <rect width="60" height="40" rx="5" fill="#dfe5ea" />
    <rect x="6" y="9" width="48" height="22" rx="11" fill="#2a7de1" />
    <circle cx="43" cy="20" r="8.500" fill="#fff" />
    <text x="14" y="23.600" fontSize="10" fill="#fff">ON</text>
  </Thing>
);

const AddressBar = (props: Props) => (
  <Thing {...props}>
    <rect width="60" height="40" rx="5" fill="#fbfaf7" />
    <path d="M5 0h50a5 5 0 0 1 5 5v8H0V5a5 5 0 0 1 5-5z" fill="#d6d1c7" />
    <circle cx="6" cy="6.500" r="1.700" fill="#e2604a" />
    <circle cx="11.500" cy="6.500" r="1.700" fill="#e0a93b" />
    <circle cx="17" cy="6.500" r="1.700" fill="#58a75c" />
    <text x="30" y="31" fontSize="13" textAnchor="middle" fill="#1a1613">.com</text>
  </Thing>
);

/** What the demo buys, one after the other. The gift card is the real purchase, at its real price. */
export const GOODS = [
  { name: "€20 gift card", usd: 22.28, Art: GiftCard },
  { name: "Hotel night", usd: 84, Art: KeyCard },
  { name: "Plane ticket", usd: 129, Art: BoardingPass },
  { name: "AI credits", usd: 25, Art: Chat },
  { name: "VPN, one year", usd: 59, Art: Switch },
  { name: "Domain name", usd: 12, Art: AddressBar },
] as const;
