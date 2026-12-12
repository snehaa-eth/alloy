"use client";

/**
 * Season 0 points (testnet). Liquid-metal moment: one pebble that keeps growing as small drops fall in
 * (points = small actions melting into one form). Then: ways to earn, the top three, the full board.
 * Points come from on-chain activity only (lib/points.ts). Copy promises rewards later, never a token or amount.
 */
import Link from "next/link";
import { useMemo } from "react";
import { Check } from "lucide-react";
import type { PointsBoard, PointsRow } from "@/lib/points";
import { POINTS } from "@/lib/points-rules";
import { useAccount } from "../hooks";
import { OdometerOnView, Rise, WordReveal } from "../motion/alloy-motion";
import { PointsDrop } from "../points/PointsDrop";
import { AlloyPass } from "../waitlist/AlloyPass";

const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
const n = (x: number) => x.toLocaleString("en-US");

const WAYS = [
  { key: "firstBuy", pts: POINTS.firstBuy, title: "First buy", note: "once", href: "/explore" },
  { key: "buys", pts: POINTS.buy, title: "Every buy", note: `up to ${POINTS.buysPerDay} a day`, href: "/explore" },
  { key: "hold", pts: POINTS.holdPerDay, title: "Keep holding", note: "per basket, daily", href: "/portfolio" },
  { key: "create", pts: POINTS.create, title: "Make a basket", note: `up to ${POINTS.createMax}`, href: "/create" },
  { key: "followers", pts: POINTS.follower, title: "Get copied", note: "per wallet", href: "/create" },
] as const;

export function PointsScreen({ board }: { board: PointsBoard }) {
  const acct = useAccount();
  const me = acct.address?.toLowerCase();
  const mine = useMemo(() => (me ? board.rows.find((r) => r.address.toLowerCase() === me) : undefined), [board.rows, me]);
  const total = useMemo(() => board.rows.reduce((s, r) => s + r.points, 0), [board.rows]);
  const top3 = board.rows.slice(0, 3);
  const rest = board.rows.slice(3, 50);
  const max = board.rows[0]?.points ?? 1;

  return (
    <div className="pts-page px-[clamp(16px,6vw,96px)] pb-24">
      {/* hero band: oxblood glow + grain; words left, the points card under a pebble that keeps growing right */}
      <section className="relative -mx-[clamp(16px,6vw,96px)] px-[clamp(16px,6vw,96px)] pb-14 md:pb-20">
        {/* glow + grain; the metal canvas is lifted above the page here (globals.css) so the chrome stays clean */}
        <div aria-hidden className="pts-band pointer-events-none absolute inset-0 overflow-hidden" />
        <div className="relative grid items-center gap-10 pt-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:pt-[clamp(40px,7vh,80px)]">
          <div>
            <Rise className="a-eyebrow">Season 0 · Testnet · Live</Rise>
            <WordReveal as="h1" immediate className="a-h1 mt-[18px] block max-w-[11ch] !text-[52px] md:!text-[clamp(56px,7.4vw,120px)] !leading-[0.92]">
              Early gets <em>rewarded.</em>
            </WordReveal>
            <Rise as="p" className="a-lede mt-6 max-w-[36ch]" delay={300}>
              Every buy, every day you hold, every copy of your basket. It stacks. Early users get rewarded at mainnet.
            </Rise>
            <Rise className="mt-9 flex flex-wrap items-end gap-x-12 gap-y-6" delay={450}>
              <div>
                <span className="a-kicker">{mine ? "Your points" : "Points earned so far"}</span>
                <span className="mt-2 flex font-display text-[64px] font-extralight leading-none tracking-[-0.03em] md:text-[84px]">
                  <OdometerOnView value={n(mine ? mine.points : total)} />
                </span>
              </div>
              <div className="pb-2">
                <span className="a-kicker">{mine ? "Rank" : "Wallets"}</span>
                <span className="mt-2 flex font-display text-[34px] font-extralight leading-none">
                  {mine ? `#${mine.rank}` : <OdometerOnView value={n(board.wallets)} />}
                </span>
              </div>
            </Rise>
            <Rise className="mt-8 flex flex-wrap items-center gap-3" delay={550}>
              <Link href="/explore" className="a-btn a-btn--cream a-btn--lg">
                {mine ? "Earn more" : "Start earning"}
              </Link>
              {mine && (
                <a className="a-btn a-btn--line a-btn--lg" href={shareUrl(mine)} target="_blank" rel="noreferrer">
                  Share my rank
                </a>
              )}
            </Rise>
          </div>

          <div className="relative mx-auto h-[460px] w-full max-w-[460px] md:h-[560px]">
            <PointsDrop points={mine?.points ?? 0} className="absolute inset-x-[-10%] top-[-4%] h-[330px] md:h-[400px]" />
            <div className="absolute inset-x-0 bottom-0 rotate-[-3deg]">
              <AlloyPass
                position={null}
                holder={mine ? short(mine.address) : acct.signedIn && me ? short(me) : "you, soon"}
                pill="Season 0"
                numLabel="Points"
                numText={mine ? n(mine.points) : "····"}
                holderLabel="Wallet"
                aside={{ label: "Rank", value: mine ? `#${mine.rank} of ${n(board.wallets)}` : "–" }}
                label="Alloy Season 0 points card"
              />
            </div>
          </div>
        </div>
      </section>

      {/* live ticker: who's stacking */}
      {board.rows.length > 0 && (
        <div className="pts-ticker relative -mx-[clamp(16px,6vw,96px)] overflow-hidden border-y border-line bg-[#0C0A0A] py-3.5" aria-hidden>
          <div className="pts-ticker__track flex w-max gap-10 font-mono text-[12px] uppercase tracking-[0.18em]">
            {[0, 1].map((k) => (
              <div key={k} className="flex gap-10">
                {board.rows.slice(0, 20).map((r) => (
                  <span key={r.address + k} className="flex items-center gap-3 whitespace-nowrap">
                    <span className="text-dim">#{r.rank}</span>
                    <span className="normal-case tracking-[0.06em] text-ink">{short(r.address)}</span>
                    <span className="text-[#E39B6E]">{n(r.points)} pts</span>
                    <span className="text-dim">{r.followers ? `${r.followers} copies` : `${r.holdDays}d held`}</span>
                    <span className="text-dim">◆</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ways to earn */}
      <section className="mt-16 md:mt-20">
        <span className="a-kicker">Ways to earn</span>
        <div className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-5">
          {WAYS.map((w, i) => {
            const done = !!mine && mine.breakdown[w.key] > 0;
            return (
              <Link
                key={w.key}
                href={w.href}
                className={`group relative flex flex-col justify-between gap-8 bg-[#0C0A0A] p-5 transition-colors hover:bg-[#151112] md:min-h-[200px] md:p-6 ${i === WAYS.length - 1 ? "col-span-2 md:col-span-1" : ""}`}
              >
                <span className="flex items-start justify-between">
                  <span className="num font-display text-[44px] font-extralight leading-none tracking-[-0.03em] md:text-[52px]">
                    <span className="text-dim">+</span>
                    {w.pts}
                  </span>
                  {done && (
                    <span className="mt-1 grid h-6 w-6 place-items-center rounded-full border border-[#3DBE8B]/50 text-[#3DBE8B]" title="Done">
                      <Check size={14} />
                    </span>
                  )}
                </span>
                <span>
                  <span className="block text-[15px]">{w.title}</span>
                  <span className="a-kicker mt-1 block !text-[10px]">{w.note}</span>
                </span>
                <span className="absolute bottom-5 right-5 text-dim transition-transform group-hover:translate-x-1 md:bottom-6 md:right-6">→</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* top three */}
      <section className="mt-16 md:mt-20">
        <div className="flex items-end justify-between">
          <span className="a-kicker">Leaderboard</span>
          <span className="a-kicker !normal-case !tracking-normal">updates every minute</span>
        </div>
        {board.rows.length === 0 ? (
          <p className="mt-6 text-mute">No points yet. The first buy takes the top spot.</p>
        ) : (
          <>
            <div className="mt-4 grid gap-3 md:grid-cols-3 md:items-end">
              {[top3[1], top3[0], top3[2]].map((r, i) =>
                r ? <Podium key={r.address} r={r} me={me} tall={i === 1} order={i === 1 ? "order-first md:order-none" : ""} /> : <div key={i} className="hidden md:block" />,
              )}
            </div>

            {rest.length > 0 && (
              <ol className="mt-3 overflow-hidden rounded-2xl border border-line">
                {rest.map((r) => {
                  const isMe = r.address.toLowerCase() === me;
                  return (
                    <li key={r.address} className={`relative flex items-center gap-4 border-b border-line px-5 py-4 last:border-b-0 ${isMe ? "bg-white/[0.04]" : ""}`}>
                      <span className="num w-8 text-dim">{r.rank}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-mono text-sm">
                          {short(r.address)}
                          {isMe && <span className="ml-2 font-sans text-xs text-[#E39B6E]">you</span>}
                        </span>
                        <span className="mt-2 block h-[3px] w-full max-w-[420px] overflow-hidden rounded-full bg-white/[0.06]">
                          <span className="block h-full rounded-full bg-[#F3F1EE]/40" style={{ width: `${Math.max(3, (r.points / max) * 100)}%` }} />
                        </span>
                      </span>
                      <span className="a-kicker hidden !normal-case !tracking-normal sm:inline">{stats(r)}</span>
                      <span className="num w-20 text-right font-display text-xl font-light">{n(r.points)}</span>
                    </li>
                  );
                })}
              </ol>
            )}
          </>
        )}
        <p className="mt-8 max-w-[70ch] text-xs text-dim">
          Points come only from on-chain activity on Base Sepolia. Farming with many wallets or wash trades gets removed. Points have no cash value and rewards are not guaranteed.
        </p>
      </section>
    </div>
  );
}

function shareUrl(r: PointsRow) {
  const text = `I'm #${r.rank} on the Alloy Season 0 leaderboard with ${r.points.toLocaleString("en-US")} points.\n\nCopying stock baskets on @base testnet. Early gets rewarded:`;
  return `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent("https://alloyfi.vercel.app/points")}`;
}

function stats(r: PointsRow) {
  return `${r.buys} ${r.buys === 1 ? "buy" : "buys"} · ${r.holdDays}d held${r.followers ? ` · ${r.followers} copies` : ""}`;
}

function Podium({ r, me, tall, order }: { r: PointsRow; me?: string; tall: boolean; order: string }) {
  const isMe = r.address.toLowerCase() === me;
  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border p-6 ${order} ${tall ? "min-h-[240px] border-[#F3F1EE]/25 bg-[linear-gradient(180deg,rgba(109,15,36,0.35),rgba(12,10,10,0)_70%)]" : "min-h-[200px] border-line"}`}
    >
      <span className="flex items-start justify-between">
        <span className={`font-display font-extralight leading-none tracking-[-0.04em] ${tall ? "text-[88px]" : "text-[64px] text-mute"}`}>{r.rank}</span>
        {isMe && <span className="a-kicker !text-[#E39B6E]">you</span>}
      </span>
      <span>
        <span className="block font-mono text-sm">{short(r.address)}</span>
        <span className="a-kicker mt-1 block !normal-case !tracking-normal">{stats(r)}</span>
        <span className="num mt-4 block font-display text-[34px] font-light leading-none">
          {n(r.points)} <span className="text-sm text-mute">pts</span>
        </span>
      </span>
    </div>
  );
}
