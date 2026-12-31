import type { ReactNode } from "react";
import { CODE_URL } from "@/config";

export function CoffeeBag({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 74 100" className={className} aria-hidden fontFamily="inherit">
      <path d="M8 14h58l4 82a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="#b98a55" />
      <path d="M8 14h58l.7 14H7.300z" fill="#a67845" />
      <path d="M10 3h54l2 11H8z" fill="#c89a63" />
      <path d="M10 8.500h54" stroke="#8a6236" strokeWidth="1.500" strokeDasharray="2.500 2" />
      <path d="M8 14 4 96M66 14l4 82" stroke="#94693b" strokeWidth="1.500" />
      <rect x="15" y="38" width="44" height="44" rx="2" fill="#f4eee1" />
      <path d="M37 45c-7 0-11 5-11 10s4 9 11 9 11-4 11-9-4-10-11-10z" fill="#4a2f1b" />
      <path d="M37 45c-4 6 4 12 0 19" fill="none" stroke="#f4eee1" strokeWidth="1.800" />
      <path d="M22 71h30M27 76h20" stroke="#4a2f1b" strokeWidth="1.800" strokeLinecap="round" />
    </svg>
  );
}

const Pointer = () => (
  <svg viewBox="0 0 20 24" className="pointer" aria-hidden>
    <path d="M2 1.500v17l4.700-4.200 3 7 3.400-1.500-3-6.800h6.400z" fill="#fff" stroke="#0c0b0a" strokeWidth="1.400" strokeLinejoin="round" />
  </svg>
);

const STEPS: readonly { title: string; text: ReactNode; art: ReactNode }[] = [
  {
    title: "Load it in Chrome",
    text: "Unzip the test build. In chrome://extensions, turn on Developer mode, click Load unpacked and pick the folder.",
    art: (
      <div className="mini">
        <div className="mini-bar"><i /><i /><i /><span>chrome://extensions</span></div>
        <div className="p-3.5">
          <div className="flex items-center justify-between text-[11.5px]">Developer mode <span className="toggle" /></div>
          <div className="mini-load">Load unpacked</div>
          <div className="mini-card">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/noir.png" alt="" width={20} height={19} /> zecline test build
          </div>
        </div>
      </div>
    ),
  },
  {
    title: "Create a new wallet",
    text: "Leave it empty. Never import your main wallet in a test build.",
    art: (
      <div className="mini mini-dark">
        <div className="flex flex-col items-center p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/noir.png" alt="" width={42} height={40} className="brightness-135" />
          <div className="mt-2 text-[13px]">New wallet</div>
          <div className="dots" aria-hidden>{[0, 1, 2, 3, 4, 5, 6].map((n) => <i key={n} style={{ animationDelay: `${n * 0.16}s` }} />)}</div>
          <div className="mt-3 w-full rounded-md bg-[#05df8c] py-1.5 text-center text-[11.5px] font-medium text-night">Create</div>
        </div>
      </div>
    ),
  },
  {
    title: "Press Pay in the shop",
    text: "The window opens with a live quote in ZEC. If you do pay, the money goes back to your own address.",
    art: (
      <div className="mini">
        <div className="mini-bar"><i /><i /><i /><span>zecline.com/shop</span></div>
        <div className="flex items-end gap-4 p-4">
          <CoffeeBag className="h-24" />
          <span className="relative mb-1 flex-1">
            <span className="mini-pay">Pay 2 USDT</span>
            <Pointer />
          </span>
        </div>
      </div>
    ),
  },
];

/** The three steps to try the real wallet, each one drawn. */
export function Install() {
  return (
    <>
      <ol className="grid gap-3 lg:grid-cols-3">
        {STEPS.map(({ title, text, art }, index) => (
          <li key={title} className="reveal tile criterion">
            <div aria-hidden className="tile-art">{art}</div>
            <h3>
              <span className="mr-2 text-amber">{index + 1}</span>
              {title}
            </h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <a href={`${CODE_URL}/releases/latest`} target="_blank" rel="noreferrer" className="btn-shine inline-flex h-12 items-center rounded-xl bg-amber px-6 text-[15px] font-medium text-night transition hover:brightness-110">
          Download the test build
        </a>
        <a href="/shop" target="_blank" className="btn btn-quiet inline-flex flex-none items-center px-6">Open the demo shop</a>
        <p className="text-[14px] text-muted sm:ml-3">Experimental and not audited, small amounts only.</p>
      </div>
    </>
  );
}
