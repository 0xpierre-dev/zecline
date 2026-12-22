"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { type Address, type Hex, formatUnits, isAddress, isAddressEqual, parseUnits, zeroAddress } from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { type Token, client, estimateBuyGas, estimateOut, parseToken, readToken } from "@/lib/chain";
import { BUY_GAS_PERCENT, MAX_FEE, ORDER_TTL, ROUTER, SLIPPAGE_BPS, USDT, ZEC_ON_BNB } from "@/lib/config";
import { routerAbi } from "@/lib/generated";
import { type Outcome, findFill, readFill } from "@/lib/fill";
import { type Order, depositAddress, fromWire, randomSalt, toWire } from "@/lib/order";
import { type Pending, restoreFromLink, setPending, toLink, usePending } from "@/lib/pending";
import { picture } from "@/lib/pictures";
import { type Prices, type SwapStatus, announce, prices, quote, swapStatus } from "@/lib/swap";
import { type Launch, trending } from "@/lib/trending";
import { type Wallet, connect, hasWallet, pay } from "@/lib/wallet";


type Phase = "form" | "signing" | "swapping" | "buying" | "done" | "refunded";
type Estimate = { key: string; bnb: bigint; tokens: bigint };

const STEPS: { phase: Phase; label: string }[] = [
  { phase: "signing", label: "Sign" },
  { phase: "swapping", label: "Swap" },
  { phase: "buying", label: "Buy" },
  { phase: "done", label: "Yours" },
];
const PROGRESS: Record<Phase, number> = { form: 0, signing: 0.12, swapping: 0.5, buying: 0.82, done: 1, refunded: 1 };

function compact(value: bigint, decimals: number) {
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 2 }).format(
    Number(formatUnits(value, decimals)),
  );
}

/** Keeps what a number field may hold: digits and one decimal point. */
function numeric(raw: string, decimals: number) {
  let s = raw.replace(/,/g, ".").replace(/[^\d.]/g, "");
  const dot = s.indexOf(".");
  if (dot !== -1) s = s.slice(0, dot + 1) + s.slice(dot + 1).replace(/\./g, "").slice(0, decimals);
  s = s.replace(/^0+(?=\d)/, "");
  return (s.startsWith(".") ? `0${s}` : s).slice(0, 14);
}

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const roundDollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

/** What a launch is worth in dollars, when it is priced in something we have a price for. */
function worth(cap: bigint, quote: Address, rates: Prices | null) {
  const amount = Number(formatUnits(cap, 18));
  if (isAddressEqual(quote, zeroAddress)) return rates ? roundDollars.format(amount * rates.bnb) : null;
  if (isAddressEqual(quote, ZEC_ON_BNB)) return rates ? roundDollars.format(amount * rates.zec) : null;
  return isAddressEqual(quote, USDT) ? roundDollars.format(amount) : null;
}
const trim = (n: number, decimals: number) => n.toFixed(decimals).replace(/\.?0+$/, "");

function zatoshi(zec: string): bigint | null {
  if (!/^\d*\.?\d{0,8}$/.test(zec) || !Number(zec)) return null;
  return parseUnits(zec, 8);
}

export function Widget({ onProgress }: { onProgress: (p: number) => void }) {
  const pending = usePending();
  useEffect(restoreFromLink, []);
  const [stage, setPhase] = useState<Phase>("form");
  const [link, setLink] = useState<"copied" | "shown" | null>(null);
  const [swap, setSwap] = useState<SwapStatus>("waiting");
  const phase: Phase = pending && stage === "form" ? "swapping" : stage;
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [tokenInput, setTokenInput] = useState("");
  const [token, setToken] = useState<Token | null>(null);
  const [typed, setTyped] = useState("");
  const [launches, setLaunches] = useState<Launch[] | null>(null);
  const [browsing, setBrowsing] = useState(false);
  const [inDollars, setInDollars] = useState(false);
  const [rates, setRates] = useState<Prices | null>(null);
  const price = rates?.zec ?? null;
  const [recipient, setRecipient] = useState("");
  const [fresh, setFresh] = useState<Hex | null>(null);
  const [saved, setSaved] = useState<false | "copied" | "shown">(false);
  const [quoted, setQuoted] = useState<Estimate | null>(null);
  const [done, setDone] = useState<{ symbol: string; amount: string | null; paid: string; to: string; hash: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const ticking = useRef(false);

  useEffect(() => onProgress(PROGRESS[phase]), [phase, onProgress]);

  useEffect(() => {
    const address = parseToken(tokenInput);
    if (!address) return;
    let stale = false;
    readToken(address)
      .then((t) => !stale && setToken(t))
      .catch((e: Error) => !stale && setError(e.message.split("\n")[0]));
    return () => {
      stale = true;
    };
  }, [tokenInput]);

  useEffect(() => {
    let stale = false;
    const load = () =>
      prices()
        .then((p) => !stale && p && setRates(p))
        .catch(() => {});
    load();
    const timer = setInterval(load, 60_000);
    return () => {
      stale = true;
      clearInterval(timer);
    };
  }, []);

  // The order is always made in ZEC; dollars are only another way to type it.
  const zec = !inDollars ? typed : price && Number(typed) ? trim(Number(typed) / price, 8) : "";
  const other = !Number(zec) || !price ? null : inDollars ? `${trim(Number(zec), 6)} ZEC` : dollars.format(Number(zec) * price);

  function swapUnit() {
    if (!price) return;
    setTyped(!Number(zec) ? "" : inDollars ? zec : (Number(zec) * price).toFixed(2));
    setInDollars(!inDollars);
  }

  const amount = zatoshi(zec);
  const to = isAddress(recipient) ? (recipient as Address) : null;
  const key = `${token?.address}:${amount}`;
  const estimate = quoted?.key === key ? quoted : null;

  function pickToken(value: string) {
    setTokenInput(value);
    setToken(null);
    setError(null);
    setBrowsing(false);
  }

  function browse() {
    setBrowsing(!browsing);
    if (browsing) return;
    setLaunches(null);
    trending()
      .then(setLaunches)
      .catch(() => setLaunches([]));
  }

  useEffect(() => {
    if (!token || !amount) return;
    let stale = false;
    const timer = setTimeout(async () => {
      try {
        const q = await quote({ zatoshi: amount, recipient: to ?? token.address, owner: to ?? token.address });
        if (q.bnbOut <= MAX_FEE) throw new Error("Amount too small");
        const tokens = await estimateOut(token.address, q.bnbOut - MAX_FEE);
        if (!stale) setQuoted({ key, bnb: q.bnbOut, tokens });
      } catch (e) {
        if (!stale) setError((e as Error).message.split("\n")[0]);
      }
    }, 450);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [token, amount, to, key]);

  const onConnect = useCallback(async () => {
    setError(null);
    try {
      if (!(await hasWallet())) {
        window.open("https://zknoir.com", "_blank", "noopener,noreferrer");
        return null;
      }
      const w = await connect();
      setWallet(w);
      return w;
    } catch (e) {
      setError((e as Error).message.split("\n")[0]);
      return null;
    }
  }, []);

  function newWallet() {
    const key = generatePrivateKey();
    setFresh(key);
    setSaved(false);
    setRecipient(privateKeyToAccount(key).address);
  }

  async function submit() {
    if (!token || !amount || !to || !ROUTER) return;
    setBusy(true);
    setError(null);
    try {
      const w = wallet ?? (await onConnect());
      if (!w) return;
      setPhase("signing");

      const dry = await quote({ zatoshi: amount, recipient: to, owner: to });
      const spend = dry.minBnbOut - MAX_FEE;
      const expected = await estimateOut(token.address, spend);
      const draft: Order = {
        token: token.address,
        recipient: to,
        minOut: (expected * (10_000n - SLIPPAGE_BPS)) / 10_000n,
        maxFee: MAX_FEE,
        deadline: BigInt(Math.floor(Date.now() / 1000) + ORDER_TTL),
        buyGas: 0n,
        salt: randomSalt(),
      };
      // The order says how much gas its buy must get: what it takes now, with room for the launch to move.
      const order: Order = { ...draft, buyGas: ((await estimateBuyGas(draft, spend)) * BUY_GAS_PERCENT) / 100n };
      const deposit = depositAddress(ROUTER, order);
      // The BNB is about to be sent there for good: make sure the contract agrees on the address.
      const theirs = await client.readContract({ address: ROUTER, abi: routerAbi, functionName: "depositAddress", args: [order] });
      if (!isAddressEqual(theirs, deposit)) throw new Error("This page is out of date with the contract. Nothing was sent.");
      const live = await quote({ zatoshi: amount, recipient: deposit, owner: to, live: true });
      if (!live.payTo) throw new Error("No route right now");

      const next: Pending = {
        order: toWire(order),
        payTo: live.payTo,
        symbol: token.symbol,
        decimals: token.decimals,
        zec,
        at: Date.now(),
        block: (await client.getBlockNumber()).toString(),
      };
      setPending(next);
      try {
        const txid = await pay(live.payTo, zec);
        void announce(live.payTo, txid);
      } catch (e) {
        setPending(null);
        throw e;
      }
      setPhase("swapping");
    } catch (e) {
      setPhase("form");
      setError((e as Error).message.split("\n")[0]);
    } finally {
      setBusy(false);
    }
  }

  // Follow the order: wait for the BNB, ask for the fill, read what it did.
  useEffect(() => {
    if (!pending || !ROUTER || (phase !== "swapping" && phase !== "buying")) return;
    const order = fromWire(pending.order);
    const deposit = depositAddress(ROUTER, order);

    const finish = (result: Outcome) => {
      setDone({
        symbol: pending.symbol,
        amount: result.bought ? compact(result.tokens, pending.decimals) : null,
        paid: pending.zec,
        to: order.recipient,
        hash: result.hash,
      });
      setPhase(result.bought ? "done" : "refunded");
      setPending(null);
    };

    const tick = async () => {
      if (ticking.current) return;
      ticking.current = true;
      try {
        const [status, balance, code] = await Promise.all([
          swapStatus(pending.payTo),
          client.getBalance({ address: deposit }),
          client.getCode({ address: deposit }),
        ]);
        setSwap(status);
        if (balance === 0n) {
          if (code) {
            // Already filled, by an earlier visit or by someone else: read it back from the chain.
            // Public nodes forget after an hour or so: by then, only that it is settled can be told.
            const past = await findFill(order, pending.block ? BigInt(pending.block) : undefined).catch(() => "forgotten" as const);
            if (past === "forgotten") {
              setPending(null);
              setError("This order is already settled: look at your BNB Chain address.");
              setPhase("form");
            } else if (past) finish(past);
          } else if (status === "refunded" || status === "failed") {
            setPending(null);
            setError("The swap failed. Your ZEC waits in NEAR Intents: open near.com with your BNB Chain wallet to withdraw it.");
            setPhase("form");
          }
          return;
        }
        setPhase("buying");
        const res = await fetch("/api/fill", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ order: pending.order }),
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error);
        // A fill that reverted leaves the BNB where it is: the next tick asks again.
        const result = await readFill(order, body.hash);
        if (result) finish(result);
      } catch {
        // Keep polling; the next tick retries.
      } finally {
        ticking.current = false;
      }
    };

    tick();
    // Whatever time is lost here is added to the wait, so look often. Browsers slow the timers of a page
    // left in the background, down to one a minute: a worker keeps the pace, and coming back looks at once.
    let clock: Worker | null = null;
    let timer: ReturnType<typeof setInterval> | undefined;
    try {
      clock = new Worker("/tick.js");
      clock.onmessage = tick;
    } catch {
      timer = setInterval(tick, 3000);
    }
    document.addEventListener("visibilitychange", tick);
    return () => {
      clock?.terminate();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [pending, phase]);

  function reset() {
    setDone(null);
    setTyped("");
    setSwap("waiting");
    setLink(null);
    setPhase("form");
  }

  if (phase !== "form") {
    const index = STEPS.findIndex((s) => s.phase === (phase === "refunded" ? "done" : phase));
    const symbol = done?.symbol ?? pending?.symbol ?? token?.symbol ?? "";
    const paid = done?.paid ?? pending?.zec ?? zec;
    const dest = done?.to ?? pending?.order.recipient ?? recipient;
    return (
      <section className="panel flex min-h-[26rem] flex-col justify-between gap-7 p-7">
        <ol className="flex items-center gap-2 text-[13px]">
          {STEPS.map((s, i) => (
            <li key={s.phase} className="flex flex-1 items-center gap-2">
              <span className={i <= index ? "text-ink" : "text-faint"}>{s.label}</span>
              {i < STEPS.length - 1 && (
                <span className={`h-px flex-1 ${i < index ? "bg-amber" : "bg-line"}`} />
              )}
            </li>
          ))}
        </ol>

        <div>
          {phase === "signing" && <Big title="Confirm in Noir Wallet" note="Your ZEC leaves the shielded pool once." />}
          {phase === "swapping" && swap === "swapping" && (
            <Big title="Swapping ZEC to BNB" note="Seconds from now. Keep this tab open." live />
          )}
          {phase === "swapping" && swap === "seen" && (
            <Big title="Zcash is confirming" note="A block or two, usually a couple of minutes. Keep this tab open." live />
          )}
          {phase === "swapping" && swap !== "swapping" && swap !== "seen" && (
            <Big title="Sending your ZEC" note="Waiting for the payment to show up on Zcash. Keep this tab open." live />
          )}
          {phase === "buying" && <Big title={`Buying ${symbol}`} note="The contract is placing your order." live />}
          {phase === "done" && <Big title={`${done?.amount} ${symbol}`} note="Delivered to your address." />}
          {phase === "refunded" && (
            <Big title="Price moved too far" note="Your BNB was sent to your address instead." />
          )}
        </div>

        <dl className="divide-y divide-line/60 rounded-xl bg-night px-5 py-1">
          {paid && <Row label={done ? "You paid" : "You pay"}>{paid} ZEC</Row>}
          {pending && !done && (
            <Row label="You get at least">
              {compact(BigInt(pending.order.minOut), pending.decimals)} {symbol}
            </Row>
          )}
          {dest && (
            <Row label="To">
              {dest.slice(0, 6)}…{dest.slice(-4)}
            </Row>
          )}
          {pending && !done && (
            <Row label="Elapsed">
              <Elapsed since={pending.at} />
            </Row>
          )}
          {done && (
            <Row label="Receipt">
              <a
                href={`https://bscscan.com/tx/${done.hash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-amber hover:underline"
              >
                BscScan ↗
              </a>
            </Row>
          )}
        </dl>

        {phase === "done" || phase === "refunded" ? (
          <button onClick={reset} className="btn-quiet">
            New order
          </button>
        ) : phase === "signing" ? (
          // Noir Wallet 2.3 cannot price a site's payment while it is docked as a side panel.
          <p className="text-[13px] text-faint">
            Noir Wallet only offers <span className="text-ink">Retry</span>? Reject, turn off{" "}
            <span className="text-ink">Sidebar</span> in its menu, then buy again.
          </p>
        ) : (
          <div className="text-[13px] text-faint">
            <p>
              Reloading is fine, but the order lives in this browser only.{" "}
              {pending && (
                <button
                  type="button"
                  onClick={() =>
                    navigator.clipboard.writeText(toLink(pending)).then(
                      () => setLink("copied"),
                      () => setLink("shown"),
                    )
                  }
                  className="text-amber hover:underline"
                >
                  {link === "copied" ? "Link copied" : "Copy its link"}
                </button>
              )}{" "}
              to follow it from anywhere.
            </p>
            {/* Where the clipboard is refused, the link is shown to be copied by hand. */}
            {pending && link === "shown" && (
              <input
                readOnly
                value={toLink(pending)}
                onFocus={(e) => e.target.select()}
                aria-label="Link to this order"
                className="mt-2 w-full truncate rounded-lg bg-night px-3 py-2 font-mono text-[12px] text-muted outline-none"
              />
            )}
          </div>
        )}
      </section>
    );
  }

  const ready = Boolean(token && amount && to && estimate && ROUTER && (!fresh || saved));

  return (
    <section className="panel p-2">
      <Field label="You pay" aside={other && `≈ ${other}`}>
        {inDollars && <span className="amount flex-none text-faint">$</span>}
        <input
          inputMode="decimal"
          autoComplete="off"
          placeholder="0.00"
          value={typed}
          onChange={(e) => setTyped(numeric(e.target.value, inDollars ? 2 : 8))}
          className="amount"
          aria-label={inDollars ? "Amount in dollars" : "Amount in ZEC"}
        />
        <button
          type="button"
          onClick={swapUnit}
          disabled={!price}
          title={inDollars ? "Type in ZEC" : "Type in dollars"}
          className="flex shrink-0 items-center gap-1.5 rounded-full border border-line px-3 py-1 text-[13px] text-muted transition hover:border-faint hover:text-ink disabled:hover:border-line disabled:hover:text-muted"
        >
          {inDollars ? "USD" : "ZEC"}
          {price && (
            <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
              <path d="M3.5 1.5v9M3.5 1.5 1.5 3.5M3.5 1.5l2 2M8.5 10.5v-9M8.5 10.5l-2-2M8.5 10.5l2-2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </button>
      </Field>

      <Field
        label="You get"
        aside={
          token &&
          [worth(token.cap, token.quote, rates) && `worth ${worth(token.cap, token.quote, rates)}`, `${Math.round(token.progress * 100)}% of curve`]
            .filter(Boolean)
            .join(" · ")
        }
      >
        {token ? (
          <button onClick={() => pickToken("")} className="flex min-w-0 flex-1 items-baseline gap-3 text-left">
            <span className="amount truncate">{estimate ? compact(estimate.tokens, token.decimals) : "…"}</span>
          </button>
        ) : (
          <input
            placeholder="Paste a Four.meme token"
            value={tokenInput}
            onChange={(e) => pickToken(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-[17px] outline-none placeholder:text-faint"
            aria-label="Four.meme token address or link"
            spellCheck={false}
          />
        )}
        {token && (
          <Unit>
            <Avatar
              address={token.address}
              symbol={token.symbol}
              listed={Boolean(launches?.some((l) => l.address.toLowerCase() === token.address.toLowerCase()))}
            />
            {token.symbol}
          </Unit>
        )}
        {!token && !tokenInput && (
          <button type="button" onClick={browse} className="shrink-0 text-[13px] text-amber hover:underline">
            {browsing ? "Close" : "Trending"}
          </button>
        )}
      </Field>

      {browsing && !token && (
        <div className="mb-2 rounded-xl bg-night px-5 py-3">
          <p className="flex justify-between text-[12px] tracking-wide text-faint">
            <span>Most bought in the last hour</span>
            <span>worth · curve filled</span>
          </p>
          {!launches ? (
            <p className="py-3 text-[13px] text-faint">Reading the chain…</p>
          ) : !launches.length ? (
            <p className="py-3 text-[13px] text-faint">No launch was bought in the last hour.</p>
          ) : (
            <ul className="mt-1">
              {launches.map((launch) => {
                const filled = Math.round(launch.progress * 100);
                return (
                  <li key={launch.address}>
                    <button
                      type="button"
                      onClick={() => pickToken(launch.address)}
                      className="group flex w-full items-center gap-3 py-2 text-left"
                    >
                      <Avatar address={launch.address} symbol={launch.symbol} listed />
                      <span className="max-w-[40%] shrink-0 truncate text-[15px] text-ink">{launch.symbol}</span>
                      <span className="min-w-0 flex-1 truncate text-[13px] text-faint group-hover:text-muted">{launch.name}</span>
                      <span className="shrink-0 font-mono text-[12px] text-muted">{worth(launch.cap, launch.quote, rates)}</span>
                      <span className="hidden h-1 w-10 shrink-0 overflow-hidden rounded-full bg-line sm:block">
                        <span className="block h-full rounded-full bg-amber" style={{ width: `${filled}%` }} />
                      </span>
                      <span className="w-9 shrink-0 text-right font-mono text-[12px] text-muted">{filled}%</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      <Field label="To">
        <input
          placeholder="BNB Chain address"
          value={recipient}
          onChange={(e) => {
            setRecipient(e.target.value.trim());
            setFresh(null);
          }}
          className="min-w-0 flex-1 bg-transparent font-mono text-[14px] outline-none placeholder:font-sans placeholder:text-[17px] placeholder:text-faint"
          aria-label="Recipient address on BNB Chain"
          spellCheck={false}
        />
        {!recipient && (
          <button onClick={newWallet} className="shrink-0 text-[13px] text-amber hover:underline">
            Make a new one
          </button>
        )}
      </Field>

      {fresh && (
        <div className="mb-2 rounded-xl border border-amber/30 bg-amber/5 px-5 py-4 text-[13px] short:py-3">
          <p className="text-ink">
            This is the private key of your new wallet. Save it now: nothing else opens it, and it is not kept
            anywhere.
          </p>
          <div className="mt-3 flex items-center gap-3 rounded-lg bg-night px-3 py-2">
            <code
              className={`min-w-0 flex-1 select-all font-mono text-[12px] ${saved === "shown" ? "break-all text-ink" : "truncate text-muted"}`}
            >
              {fresh}
            </code>
            {/* Where the clipboard is refused, the key is shown in full to be copied by hand. */}
            <button
              type="button"
              onClick={() =>
                navigator.clipboard.writeText(fresh).then(
                  () => setSaved("copied"),
                  () => setSaved("shown"),
                )
              }
              className="shrink-0 text-amber hover:underline"
            >
              {saved === "copied" ? "Copied" : saved === "shown" ? "Select it" : "Copy"}
            </button>
          </div>
        </div>
      )}

      <div>
        <button onClick={wallet ? submit : onConnect} disabled={busy || (wallet ? !ready : false)} className="btn">
          {!wallet ? "Connect Noir Wallet" : busy ? "Preparing…" : "Buy"}
        </button>
        <p className="mt-3 mb-1 min-h-5 px-5 text-[13px] text-faint">
          {error ? (
            <span className="text-rust">{error}</span>
          ) : fresh && !saved ? (
            "Copy the key of the new wallet before buying."
          ) : estimate ? (
            `≈ ${Number(formatUnits(estimate.bnb, 18)).toFixed(4)} BNB · a few minutes, the time Zcash confirms · refunded in BNB if the price slips`
          ) : !ROUTER ? (
            "Preview only: the router is not deployed yet."
          ) : wallet ? (
            `${wallet.balance} ZEC shielded`
          ) : (
            "No BNB wallet to fund. No gas to find."
          )}
        </p>
      </div>
    </section>
  );
}

function Field({ label, aside, children }: { label: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <label className="mb-2 block rounded-xl bg-night px-5 py-4 focus-within:ring-1 focus-within:ring-line short:py-3">
      <span className="flex justify-between gap-3 text-[12px] tracking-wide text-faint">
        {label}
        {aside && <span className="font-mono tracking-normal text-muted">{aside}</span>}
      </span>
      <span className="mt-1 flex min-h-[42px] items-center gap-3 short:min-h-9">{children}</span>
    </label>
  );
}

function Unit({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex shrink-0 items-center gap-2 rounded-full border border-line px-3 py-1 text-[13px] text-muted">
      {children}
    </span>
  );
}

/** The launch's picture when it is one of the listed ones, its first letter otherwise. */
function Avatar({ address, symbol, listed }: { address: string; symbol: string; listed: boolean }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    if (!listed) return;
    let stale = false;
    picture(address).then((url) => !stale && setSrc(url));
    return () => {
      stale = true;
    };
  }, [address, listed]);

  return (
    <span className="grid size-6 shrink-0 place-items-center overflow-hidden rounded-full bg-line text-[11px] text-muted">
      {listed && src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" referrerPolicy="no-referrer" className="size-full object-cover" onError={() => setSrc(null)} />
      ) : (
        [...symbol][0]
      )}
    </span>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="text-[13px] text-faint">{label}</dt>
      <dd className="truncate font-mono text-[14px] text-ink">{children}</dd>
    </div>
  );
}

function Elapsed({ since }: { since: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const s = Math.max(0, Math.floor((now - (since || now)) / 1000));
  return (
    <>
      {Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}
    </>
  );
}

function Big({ title, note, live }: { title: string; note: string; live?: boolean }) {
  return (
    <div>
      <h2 className="font-display text-[2rem] leading-[1.05] text-ink sm:text-[2.6rem]">
        {title}
        {live && <span className="ml-1 inline-block animate-pulse text-amber">.</span>}
      </h2>
      <p className="mt-3 text-[15px] text-muted">{note}</p>
    </div>
  );
}
