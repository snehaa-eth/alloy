"use client";

/**
 * Season 0 points (testnet): your points, how to earn more, and the leaderboard.
 * Points come from on-chain activity only (lib/points.ts). Copy promises rewards later, never a token or amount.
 */
import Link from "next/link";
import { useMemo } from "react";
import type { PointsBoard } from "@/lib/points";
import { POINTS } from "@/lib/points-rules";
import { useAccount } from "../hooks";
import { Rise, WordReveal } from "../motion/alloy-motion";

const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
const n = (x: number) => x.toLocaleString("en-US");

const TASKS = [
  { key: "firstBuy", title: "Make your first buy", pts: `+${POINTS.firstBuy}`, note: "once", href: "/explore", cta: "Explore" },
  { key: "buys", title: "Buy a basket", pts: `+${POINTS.buy}`, note: `each buy, up to ${POINTS.buysPerDay} a day`, href: "/explore", cta: "Explore" },
  { key: "hold", title: "Keep holding", pts: `+${POINTS.holdPerDay}`, note: "per basket, every day", href: "/portfolio", cta: "Portfolio" },
  { key: "create", title: "Create a basket", pts: `+${POINTS.create}`, note: `each, up to ${POINTS.createMax}`, href: "/create", cta: "Create" },
  { key: "followers", title: "Get followers", pts: `+${POINTS.follower}`, note: "for every wallet that copies your basket", href: "/create", cta: "Create" },
] as const;

export function PointsScreen({ board }: { board: PointsBoard }) {
  const acct = useAccount();
  const me = acct.address?.toLowerCase();
  const mine = useMemo(() => (me ? board.rows.find((r) => r.address.toLowerCase() === me) : undefined), [board.rows, me]);
  const top = board.rows.slice(0, 50);

  return (
    <div className="px-[clamp(16px,6vw,96px)] pb-24">
      <header className="pt-10 md:pt-[clamp(56px,9vh,96px)]">
        <Rise className="a-eyebrow">Season 0 · Testnet</Rise>
        <WordReveal as="h1" immediate className="a-h1 mt-[18px] block max-w-[14ch] !text-[42px] md:!text-[clamp(40px,5vw,76px)]">
          Early gets <em>rewarded.</em>
        </WordReveal>
        <Rise as="p" className="a-lede mt-4 max-w-[52ch]" delay={300}>
          Use Alloy on testnet and earn points. Early users will be rewarded when Alloy goes to mainnet.
        </Rise>
      </header>

      <section className="mt-10 grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="rounded-2xl border border-line p-6">
          <span className="a-kicker">Your points</span>
          {acct.signedIn && me ? (
            <>
              <div className="num mt-2 font-display text-[56px] font-extralight leading-none tracking-[-0.03em]">{n(mine?.points ?? 0)}</div>
              <p className="mt-2 text-sm text-mute">
                {mine ? `Rank #${mine.rank} of ${n(board.wallets)}` : "No points yet. Copy a basket to start."}
              </p>
              {mine && (
                <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                  <dt className="text-mute">Buys</dt>
                  <dd className="num text-right">{n(mine.breakdown.firstBuy + mine.breakdown.buys)}</dd>
                  <dt className="text-mute">Holding</dt>
                  <dd className="num text-right">{n(mine.breakdown.hold)}</dd>
                  <dt className="text-mute">Creating</dt>
                  <dd className="num text-right">{n(mine.breakdown.create)}</dd>
                  <dt className="text-mute">Followers</dt>
                  <dd className="num text-right">{n(mine.breakdown.followers)}</dd>
                </dl>
              )}
            </>
          ) : (
            <>
              <div className="num mt-2 font-display text-[56px] font-extralight leading-none tracking-[-0.03em] text-dim">–</div>
              <p className="mt-2 text-sm text-mute">Sign in to see your points.</p>
              <Link href="/explore" className="a-btn a-btn--buy mt-5 inline-flex">
                Start earning
              </Link>
            </>
          )}
        </div>

        <div className="rounded-2xl border border-line p-6">
          <span className="a-kicker">How to earn</span>
          <ul className="mt-3 divide-y divide-line">
            {TASKS.map((t) => {
              const done = !!mine && mine.breakdown[t.key] > 0;
              return (
                <li key={t.key} className="flex items-center gap-4 py-3">
                  <span className={`num w-14 shrink-0 font-display text-lg ${done ? "gain" : ""}`}>{t.pts}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block">{t.title}</span>
                    <span className="block text-xs text-mute">{t.note}</span>
                  </span>
                  <Link href={t.href} className="a-btn a-btn--line shrink-0 !h-9 !px-3 text-sm">
                    {done ? "Again" : t.cta}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="mt-12">
        <div className="flex items-end justify-between">
          <span className="a-kicker">Leaderboard</span>
          <span className="text-xs text-mute">{n(board.wallets)} wallets · updates every minute</span>
        </div>
        {top.length === 0 ? (
          <p className="mt-6 text-mute">No points yet. Be the first: copy a basket.</p>
        ) : (
          <ol className="mt-4 divide-y divide-line rounded-2xl border border-line">
            {top.map((r) => {
              const isMe = r.address.toLowerCase() === me;
              return (
                <li key={r.address} className={`flex items-center gap-4 px-5 py-3 ${isMe ? "bg-[rgba(227,155,110,0.08)]" : ""}`}>
                  <span className="num w-8 text-mute">{r.rank}</span>
                  <span className="min-w-0 flex-1 truncate font-mono text-sm">
                    {short(r.address)}
                    {isMe && <span className="ml-2 font-sans text-xs text-mute">you</span>}
                  </span>
                  <span className="hidden text-xs text-mute sm:inline">
                    {r.buys} buys · {r.holdDays}d held{r.followers ? ` · ${r.followers} followers` : ""}
                  </span>
                  <span className="num w-20 text-right font-display text-lg">{n(r.points)}</span>
                </li>
              );
            })}
          </ol>
        )}
        <p className="mt-6 max-w-[70ch] text-xs text-dim">
          Points come only from on-chain activity on Base Sepolia. Wallets that farm with many accounts or wash trades can be removed. Points have no cash value, and rewards are not guaranteed.
        </p>
      </section>
    </div>
  );
}
