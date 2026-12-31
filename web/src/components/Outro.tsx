import Link from "next/link";
import { CODE_URL, PROJECT_URL } from "@/config";
import { Bnb, GitHub, Near, Trophy } from "./Coins";
import { Horizon } from "./Horizon";

/** The end of every page: one last call, over the horizon, and who made it. */
export function Outro({ href, label }: { href: string; label: string }) {
  return (
    <section className="relative overflow-hidden pt-28 text-center lg:pt-36">
      <Horizon />
      <div className="relative px-6">
        <h2 className="reveal mx-auto max-w-3xl font-display text-[clamp(2.6rem,6vw,5rem)] leading-[1] tracking-[-0.015em] text-balance">Spend ZEC where nobody takes it</h2>
        <a data-beam href={href} className="btn-shine mt-10 inline-flex h-12 items-center rounded-xl bg-amber px-7 text-[15px] font-medium text-night transition hover:brightness-110">
          {label}
        </a>
      </div>
      <footer className="relative mx-auto flex max-w-6xl flex-col items-center gap-6 px-6 pt-[23rem] pb-9 text-[13.5px] text-center text-muted sm:px-10">
        <Link href="/" className="font-display text-[34px] leading-none text-ink">zecline</Link>
        <p className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-3 text-[15px] max-[359px]:text-[13px]">
          <span className="max-[479px]:w-full">Powered by</span>
          <a href="https://zknoir.com" target="_blank" rel="noreferrer" className="flex items-center gap-2 font-medium text-ink transition hover:text-amber">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/noir.png" alt="" width={26} height={25} className="brightness-135" />
            Noir Wallet
          </a>
          and
          <a href="https://near.com" target="_blank" rel="noreferrer" className="flex items-center gap-2 font-medium text-ink transition hover:text-amber">
            <Near className="size-[22px]" />
            NEAR Intents
          </a>
        </p>
        <p className="flex flex-wrap items-center justify-center gap-x-7 gap-y-3 text-[15px]">
          {CODE_URL && (
            <a href={CODE_URL} target="_blank" rel="noreferrer" className="flex items-center gap-2 font-medium text-ink transition hover:text-amber">
              <GitHub className="size-[22px]" />
              Source code
            </a>
          )}
          <a href={PROJECT_URL} target="_blank" rel="noreferrer" className="flex items-center gap-2 font-medium text-ink transition hover:text-amber">
            <Trophy className="size-[22px]" />
            Hackathon project
          </a>
          <Link href="/judges" className="font-medium text-ink transition hover:text-amber">For judges</Link>
        </p>
        <div className="signature">
          <p>
            Built by <a href="https://x.com/0xPierre_com" target="_blank" rel="noreferrer" className="link text-ink">0xPierre</a> for the{" "}
            <a href="https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon" target="_blank" rel="noreferrer" className="link whitespace-nowrap">
              <Bnb className="mr-1.5 inline-block size-4 align-[-0.2em]" />
              BNB Privacy Hackathon
            </a>
          </p>
          <p>Independent work, not an official Noir release.</p>
        </div>
      </footer>
    </section>
  );
}
