import { Demo } from "@/components/Demo";
import { CODE_URL, RUNS, VIDEO_URL } from "@/config";

const STEPS = [
  ["The site asks as usual", "It sends its normal request for BNB or USDT. It has nothing to install and nothing to change."],
  ["Your wallet offers your ZEC", "If your account cannot cover the payment, the wallet quotes it in ZEC. You see the most it can cost and you approve it once."],
  ["The site gets the exact amount", "The ZEC is exchanged through NEAR Intents and delivered straight to the site. The site receives a normal transaction hash."],
] as const;

const SOURCES = [
  ["Instant", "ZEC you already hold in NEAR Confidential, one of the private balances in Noir Wallet.", "About 15 seconds, as estimated by NEAR Intents", "No Zcash transaction when you pay."],
  ["Shielded", "Your shielded Zcash balance.", "2 to 4 minutes, mostly waiting for a Zcash block", "Your Zcash address stays hidden. The amount that leaves the pool is visible."],
  ["Transparent", "Your transparent Zcash address.", "2 to 4 minutes", "Your address and the amount are public."],
] as const;

const CASES = [
  ["You close the page halfway", "The wallet keeps following the payment. When you come back, it asks whether to use it, so you do not pay twice."],
  ["The exchange fails", "The site is not charged and the ZEC is refunded to your wallet. The Activity tab shows where the refund is."],
  ["The site uses a contract", "The wallet first adds the BNB you are missing to your account, then shows you the site’s transaction to review."],
  ["The site greys out its button", "Some sites check your balance and never ask the wallet. You can add $5, $20 or $50 from your ZEC first."],
] as const;

const LIMITS = [
  "The money reaches the site from the exchange service, not from your address. A site that checks the sender may not recognise it.",
  "A site that stops waiting after a minute may give up before a shielded payment lands.",
  "Contract purchases priced in USDT or USDC are not covered yet.",
  "Software wallets only. No Ledger, no Keystone.",
  "The payment on BNB Chain is public, and the exchange service sees the amount and the recipient.",
  "It has not been audited. Use small amounts.",
];

export default function Home() {
  return (
    <main>
      <div className="bg-zcash">
        <div className="mx-auto max-w-6xl px-5 pb-16 sm:px-8 lg:pb-24">
          <header className="flex items-center justify-between py-6 text-[15px] font-semibold">
            <span className="text-[20px] font-bold tracking-tight">zecline</span>
            <nav className="flex gap-6">
              <a href="#how" className="link">How it works</a>
              {CODE_URL && <a href={CODE_URL} className="link">Code</a>}
            </nav>
          </header>
          <div className="grid gap-12 pt-8 lg:grid-cols-[1fr_1.1fr] lg:gap-10 lg:pt-4">
            <div className="lg:pt-16">
              <h1 className="text-[clamp(2.7rem,6.4vw,4.9rem)] leading-[0.98] font-extrabold tracking-[-0.035em] text-balance">
                <span className="block">They ask for USDT.</span> <span className="block">You pay in ZEC.</span>
              </h1>
              <p className="mt-7 max-w-[31rem] text-[18px] leading-[1.55]">
                A new way to pay in Noir Wallet: use your Zcash on sites that only take BNB or USDT. The site gets the exact amount it asked for and never has to support ZEC.
              </p>
              {VIDEO_URL && (
                <a href={VIDEO_URL} className="mt-8 inline-flex h-12 items-center rounded-lg bg-ink px-6 text-[15px] font-semibold text-white hover:bg-black">
                  Watch a real payment
                </a>
              )}
            </div>
            <Demo />
          </div>
        </div>
      </div>

      <section id="how" className="mx-auto max-w-6xl scroll-mt-8 px-5 py-20 sm:px-8 lg:py-28">
        <h2 className="title max-w-2xl">The site does nothing new. Your wallet does.</h2>
        <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
          {STEPS.map(([title, text]) => (
            <li key={title} className="border-t-2 border-ink pt-5">
              <h3 className="text-[19px] font-bold tracking-tight">{title}</h3>
              <p className="mt-2 text-[16px] leading-relaxed text-dim">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-white">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
          <h2 className="title max-w-2xl">Pick which ZEC to spend</h2>
          <dl className="mt-10">
            {SOURCES.map(([name, from, time, seen]) => (
              <div key={name} className="grid gap-x-8 gap-y-2 border-t border-[#d8d8de] py-6 md:grid-cols-[10rem_1.2fr_1fr_1.2fr]">
                <dt className="text-[22px] font-bold tracking-tight">{name}</dt>
                <dd className="text-[16px] leading-relaxed">{from}</dd>
                <dd className="text-[16px] leading-relaxed font-semibold">{time}</dd>
                <dd className="text-[16px] leading-relaxed text-dim">{seen}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {RUNS.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 pt-20 sm:px-8 lg:pt-28">
          <h2 className="title">Paid for real</h2>
          <ul className="mt-10">
            {RUNS.map((run) => (
              <li key={run.bscTx} className="flex flex-wrap items-baseline gap-x-8 gap-y-1 border-t border-[#d8d8de] py-5 text-[16px]">
                <b className="w-32">{run.paid}</b>
                <span className="w-28 text-dim">{run.source}</span>
                <span className="w-24 tabular-nums">{run.took}</span>
                {run.zcashTx && <a className="link" href={`https://mainnet.zcashexplorer.app/transactions/${run.zcashTx}`}>Zcash transaction</a>}
                <a className="link" href={`https://bscscan.com/tx/${run.bscTx}`}>BNB Chain transaction</a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
        <h2 className="title max-w-2xl">When a payment does not go to plan</h2>
        <dl className="mt-12 grid gap-x-16 gap-y-10 md:grid-cols-2">
          {CASES.map(([title, text]) => (
            <div key={title}>
              <dt className="text-[19px] font-bold tracking-tight">{title}</dt>
              <dd className="mt-2 max-w-md text-[16px] leading-relaxed text-dim">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="bg-ink text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.4fr] lg:py-28">
          <h2 className="title">What it cannot do yet</h2>
          <ul className="space-y-4 text-[17px] leading-relaxed">
            {LIMITS.map((limit) => (
              <li key={limit} className="border-t border-white/20 pt-4">{limit}</li>
            ))}
          </ul>
        </div>
        <footer className="mx-auto max-w-6xl px-5 pb-10 text-[14px] text-white/65 sm:px-8">
          Independent work built on the open source code of Noir Wallet. Not an official Noir Wallet release.
        </footer>
      </section>
    </main>
  );
}
