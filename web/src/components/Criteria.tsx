import type { CSSProperties, ReactNode } from "react";
import { Bnb, Check, Ethereum, Usdc, Usdt, Zec } from "./Coins";

const PULL_REQUEST = "https://github.com/NoirWallet/noir-wallet/pull/399";

const nth = (n: number) => ({ "--n": n }) as CSSProperties;

// The seven real payments, in order, with the time each one took.
const PAID = [
  ["1:51", Usdt],
  ["0:33", Usdt],
  ["0:33", Usdt],
  ["2:55", Usdt],
  ["0:36", Usdt],
  ["0:44", Ethereum],
  ["0:16", Usdc],
] as const;

const Payments = () => (
  <ul className="grid w-full max-w-[26rem] grid-cols-7 gap-1.5">
    {PAID.map(([time, Coin], n) => (
      <li key={n} className="land text-center" style={nth(n)}>
        <span className="relative mx-auto block w-fit">
          <Coin className="size-8 sm:size-11" />
          <span className="absolute -right-1 -bottom-1 grid size-[18px] place-items-center rounded-full bg-mint text-night ring-[3px] ring-[#151412]">
            <Check className="size-2.5" />
          </span>
        </span>
        <span className="mt-3 block text-[14px] tabular-nums">{time}</span>
      </li>
    ))}
  </ul>
);

const Door = () => (
  <div className="flex w-full max-w-[25rem] items-center gap-3">
    <Zec className="size-14 shrink-0" />
    <span className="relative h-0.5 flex-1">
      <span className="dashes dashes-moving absolute inset-0 opacity-60" />
      <span className="mote" style={nth(0)} />
      <span className="mote" style={nth(1)} />
    </span>
    <div className="sticker">
      <span className="font-display text-[21px] leading-none">We accept</span>
      <span className="mt-2.5 flex gap-1.5">
        <Usdt className="size-8" />
        <Usdc className="size-8" />
        <Bnb className="size-8" />
        <Ethereum className="size-8" />
      </span>
    </div>
  </div>
);

const Arrivals = () => (
  <div className="w-full max-w-[15rem]">
    <div className="flex justify-between px-1">
      {[Usdt, Bnb, Usdc].map((Coin, n) => <Coin key={n} className="land size-10" />)}
    </div>
    <svg viewBox="0 0 240 56" preserveAspectRatio="none" className="fan block h-14 w-full" aria-hidden>
      <path d="M24 4C24 36 120 20 120 54M120 4V54M216 4C216 36 120 20 120 54" />
    </svg>
    <div className="mx-auto w-fit rounded-xl bg-[#f3ba2f] px-4 py-2 text-[15px] font-medium text-night">BNB Chain shops</div>
  </div>
);

const Checks = () => (
  <ul className="w-full max-w-[15rem] text-[15px]">
    {["Full address", "Network", "Exact amount", "Most it can cost"].map((what, n) => (
      <li key={what} className="flex items-center justify-between border-b border-white/[0.06] py-2.5 last:border-0">
        {what}
        <span className="land grid size-6 place-items-center rounded-full bg-mint/15 text-mint" style={nth(n + 1)}>
          <Check className="size-3" />
        </span>
      </li>
    ))}
  </ul>
);

const Branch = () => (
  <div className="relative w-full max-w-[15rem]">
    <svg viewBox="0 0 240 120" className="block w-full" fill="none" aria-hidden>
      <path d="M12 92h178" stroke="#4a453c" strokeWidth="3" strokeLinecap="round" />
      <path className="branch" d="M44 92c26 0 18-62 50-62h34c34 0 26 62 60 62" stroke="#f0b340" strokeWidth="3" strokeLinecap="round" />
      <circle cx="44" cy="92" r="6" fill="#151412" stroke="#4a453c" strokeWidth="3" />
      <circle cx="98" cy="30" r="6" fill="#151412" stroke="#f0b340" strokeWidth="3" />
      <circle cx="126" cy="30" r="6" fill="#f0b340" />
    </svg>
    <span className="absolute top-0 left-[42%] -translate-y-3 text-[13px] text-amber">#399</span>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src="/noir.png" alt="" width={46} height={44} className="absolute right-0 bottom-2 brightness-135" />
  </div>
);

const CRITERIA: readonly { name: string; answer: string; art: ReactNode; link: readonly [string, string]; wide?: boolean }[] = [
  {
    name: "Functionality",
    answer: "Seven real payments, from the click to the shop being paid. Two are read live above, three are on video.",
    art: <Payments />,
    link: ["Replay one", "#replay"],
    wide: true,
  },
  {
    name: "ZEC adoption",
    answer: "ZEC gets spent on sites that never added it, with nothing to swap by hand first.",
    art: <Door />,
    link: ["Watch it on real sites", "#videos"],
    wide: true,
  },
  {
    name: "BNB Chain value",
    answer: "Shops keep getting USDT, USDC or BNB, now also from people who hold none.",
    art: <Arrivals />,
    link: ["See it on the chain", "#top"],
  },
  {
    name: "User experience",
    answer: "Everything shows before anything is sent. Then you approve once.",
    art: <Checks />,
    link: ["Try the wallet", "#run"],
  },
  {
    name: "Adoption potential",
    answer: "It lives in the wallet, so shops install nothing. Noir Wallet’s team asked for the pull request.",
    art: <Branch />,
    link: ["Read the pull request", PULL_REQUEST],
  },
];

/** What the track is judged on, answered one by one. */
export function Criteria() {
  return (
    <ol className="grid gap-3 md:grid-cols-6">
      {CRITERIA.map(({ name, answer, art, link: [label, href], wide }) => (
        <li key={name} className={`reveal tile criterion ${wide ? "md:col-span-3" : "md:col-span-2"}`}>
          <div aria-hidden className="tile-art">{art}</div>
          <h3>{name}</h3>
          <p>{answer}</p>
          <a href={href} className="link self-start text-[14px]" {...(href.startsWith("#") ? {} : { target: "_blank", rel: "noreferrer" })}>
            {label}
          </a>
        </li>
      ))}
    </ol>
  );
}
