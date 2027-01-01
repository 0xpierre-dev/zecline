import type { Metadata } from "next";
import Link from "next/link";
import { Blocks } from "@/components/Blocks";
import { GitHub, Trophy } from "@/components/Coins";
import { Criteria } from "@/components/Criteria";
import { Film } from "@/components/Film";
import { Install } from "@/components/Install";
import { Outro } from "@/components/Outro";
import { Replay } from "@/components/Replay";
import { CODE_URL, PROJECT_URL } from "@/config";

export const metadata: Metadata = {
  title: "zecline · For judges",
  description: "Read a real ZEC payment from BNB Chain and replay it, without installing anything.",
  alternates: { canonical: "/judges" },
};

const SECTION = "mx-auto max-w-5xl scroll-mt-6 px-6 pt-24 sm:px-10 lg:pt-32";

export default function Judges() {
  return (
    <main id="top" className="overflow-x-clip">
      <div className="glow">
        <header className="flex items-center justify-between px-6 py-6 sm:px-10">
          <Link href="/" className="font-display text-[27px] leading-none">zecline</Link>
          <nav className="flex items-center gap-7 text-[14px] text-muted max-sm:gap-5">
            <a href={CODE_URL ?? "/"} target="_blank" rel="noreferrer" className="flex items-center gap-2 font-medium text-ink transition hover:text-amber">
              <GitHub className="size-5" /> <span className="max-sm:hidden">Source code</span>
            </a>
            <a href={PROJECT_URL} target="_blank" rel="noreferrer" className="flex items-center gap-2 font-medium text-ink transition hover:text-amber">
              <Trophy className="size-5" /> <span className="max-sm:hidden">Hackathon project</span>
            </a>
          </nav>
        </header>
        <div className="mx-auto grid max-w-5xl items-center gap-14 px-6 pt-10 sm:px-10 lg:grid-cols-[1.1fr_1fr] lg:gap-10 lg:pt-14">
          <div>
            <h1 className="line-up font-display text-[clamp(3.2rem,8vw,6rem)] leading-[0.94] tracking-[-0.02em]">Check it yourself</h1>
            <p className="mt-7 max-w-md text-[18px] leading-relaxed text-muted">
              For the judges of the BNB Privacy Hackathon. No wallet and nothing to install. Your browser is reading two of my payments from BNB Chain right now.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#replay" className="btn-shine inline-flex h-12 items-center rounded-xl bg-amber px-6 text-[15px] font-medium text-night transition hover:brightness-110">Replay a payment</a>
              <a href="#videos" className="btn btn-quiet inline-flex flex-none items-center px-6">Watch the videos</a>
            </div>
          </div>
          <Blocks />
        </div>
      </div>

      <section id="criteria" className={SECTION}>
        <h2 className="title reveal">Five criteria, five answers</h2>
        <p className="reveal mt-5 mb-12 max-w-lg text-[17px] leading-relaxed text-muted">What the ZEC track asks for, and where to check each one.</p>
        <Criteria />
      </section>

      <section id="replay" className={SECTION}>
        <h2 className="title reveal">Replay a payment</h2>
        <p className="reveal mt-5 mb-10 max-w-lg text-[17px] leading-relaxed text-muted">Two real payments of 2 USDT, made with ZEC on December 30. Start in the shop.</p>
        <Replay />
      </section>

      <section id="videos" className="mx-auto max-w-[78rem] scroll-mt-6 pt-24 lg:pt-32">
        <Film />
        <p className="mx-auto mt-10 max-w-5xl px-6 text-[14px] leading-relaxed text-muted sm:px-10">
          These three transactions would show what I bought, so they are not public here. Judges can ask me for them <a className="link text-ink" href="https://x.com/0xPierre_com" target="_blank" rel="noreferrer">on X</a>.
        </p>
      </section>

      <section id="run" className={SECTION}>
        <h2 className="title reveal">Run the real wallet</h2>
        <p className="reveal mt-5 mb-12 max-w-lg text-[17px] leading-relaxed text-muted">Three steps in Chrome. You need no ZEC to see the payment window.</p>
        <Install />
      </section>

      <Outro href="/shop" label="Open the demo shop" />
    </main>
  );
}
