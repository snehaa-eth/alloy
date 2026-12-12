/**
 * Alloy Season 0 points (testnet). Computed from on-chain history only, so nobody can fake a row:
 * every basket's share Transfer log (the same cached scan the follower counts use, lib/logscan.ts).
 *
 *   first buy ever          100
 *   each buy (one tx)        10   (at most 5 buys a day count)
 *   holding a basket          2   per basket per day held
 *   creating a basket        50   (at most 3 baskets count)
 *   a new follower           5   per unique wallet that buys a basket you created
 *
 * Excluded wallets: zero/dead, router, treasury, the Alloy team wallet and the seeded demo creators.
 * Points only; rewards at mainnet are not promised in amount or form.
 */
import { parseAbiItem, type Address } from "viem";
import type { Basket } from "./types";
import { DEFAULT_CHAIN_ID, type SupportedChainId } from "./chains";
import { getDeployment } from "./contracts";
import { getReadClient } from "./rpc";
import { scanLogs } from "./logscan";
import { KNOWN_CREATORS, memo, readTreasury, scanStart } from "./onchain";

import { POINTS } from "./points-rules";
export { POINTS };

export type PointsRow = {
  address: Address;
  points: number;
  rank: number;
  buys: number;
  holdDays: number;
  created: number;
  followers: number;
  breakdown: { firstBuy: number; buys: number; hold: number; create: number; followers: number };
};

export type PointsBoard = { rows: PointsRow[]; updatedAt: number; wallets: number };

const TRANSFER = parseAbiItem("event Transfer(address indexed from, address indexed to, uint256 amount)");
const ZERO = "0x0000000000000000000000000000000000000000";
const DEAD = "0x000000000000000000000000000000000000dead";
const DAY = 86_400;
/** Base blocks are 2 s apart; used when a log source gives no timestamp. */
const BLOCK_SEC = 2;

type Acc = {
  firstBuyAt: number | null;
  buyDays: Map<number, number>;
  buys: number;
  holdSec: number;
  created: number;
  followers: Set<string>;
};

const acc = (m: Map<string, Acc>, a: string): Acc => {
  let x = m.get(a);
  if (!x) m.set(a, (x = { firstBuyAt: null, buyDays: new Map(), buys: 0, holdSec: 0, created: 0, followers: new Set() }));
  return x;
};

export async function getPointsBoard(baskets: Basket[]): Promise<PointsBoard> {
  const chainId = DEFAULT_CHAIN_ID as SupportedChainId;
  return memo(`points:${chainId}:${baskets.length}`, 60_000, () => compute(baskets, chainId));
}

async function compute(baskets: Basket[], chainId: SupportedChainId): Promise<PointsBoard> {
  const client = getReadClient(chainId);
  const d = getDeployment(chainId);
  const start = scanStart(chainId);
  const [head, first, treasury] = await Promise.all([
    client.getBlock(),
    memo(`block:${chainId}:${start}`, 24 * 3600_000, () => client.getBlock({ blockNumber: start })),
    readTreasury(chainId, client),
  ]);
  const headNum = head.number ?? 0n;
  const headT = Number(head.timestamp);
  // Real seconds per block, measured between the factory deploy block and the head.
  const span = Number(headNum - start);
  const secPerBlock = span > 0 ? (headT - Number(first.timestamp)) / span : BLOCK_SEC;
  const timeOf = (block: bigint, t?: number) => {
    const x = t && t > 1e12 ? Math.floor(t / 1000) : t; // a source in ms
    return x ?? Math.round(headT - Number(headNum - block) * secPerBlock);
  };

  const excluded = new Set(
    [ZERO, DEAD, d.router, treasury, ...Object.keys(KNOWN_CREATORS)].filter((a): a is string => !!a).map((a) => a.toLowerCase()),
  );
  const people = new Map<string, Acc>();

  for (const b of baskets) {
    const creator = b.creator.address.toLowerCase();
    if (!excluded.has(creator)) acc(people, creator).created++;

    const logs = await scanLogs(client, { chainId, address: b.address, events: [TRANSFER], fromBlock: scanStart(chainId) });
    const sorted = [...logs].sort((x, y) => (x.blockNumber === y.blockNumber ? x.logIndex - y.logIndex : x.blockNumber < y.blockNumber ? -1 : 1));

    const bal = new Map<string, bigint>();
    const since = new Map<string, number>(); // holding since (seconds)
    const buyTx = new Set<string>(); // account:tx, one buy per tx

    for (const l of sorted) {
      const { from, to, amount } = l.args as { from: string; to: string; amount: bigint };
      const f = from.toLowerCase();
      const t = to.toLowerCase();
      const at = timeOf(l.blockNumber, l.timestamp);

      for (const [who, delta] of [[f, -amount], [t, amount]] as const) {
        if (excluded.has(who)) continue;
        const before = bal.get(who) ?? 0n;
        const after = before + delta;
        bal.set(who, after);
        if (before <= 0n && after > 0n) since.set(who, at);
        if (before > 0n && after <= 0n) {
          acc(people, who).holdSec += Math.max(0, at - (since.get(who) ?? at));
          since.delete(who);
        }
      }

      // A buy: shares minted (or sent by the router) to a real wallet that isn't this basket's creator.
      const fromMint = f === ZERO || f === d.router.toLowerCase();
      if (fromMint && !excluded.has(t) && t !== creator) {
        const key = `${t}:${l.transactionHash}`;
        if (!buyTx.has(key)) {
          buyTx.add(key);
          const p = acc(people, t);
          p.buys++;
          if (p.firstBuyAt === null || at < p.firstBuyAt) p.firstBuyAt = at;
          const day = Math.floor(at / DAY);
          p.buyDays.set(day, (p.buyDays.get(day) ?? 0) + 1);
          if (!excluded.has(creator)) acc(people, creator).followers.add(t);
        }
      }
    }
    for (const [who, s] of since) acc(people, who).holdSec += Math.max(0, headT - s);
  }

  const rows: PointsRow[] = [];
  for (const [address, p] of people) {
    let countedBuys = 0;
    for (const n of p.buyDays.values()) countedBuys += Math.min(n, POINTS.buysPerDay);
    const holdDays = p.holdSec / DAY;
    const breakdown = {
      firstBuy: p.firstBuyAt !== null ? POINTS.firstBuy : 0,
      buys: countedBuys * POINTS.buy,
      hold: Math.floor(holdDays * POINTS.holdPerDay),
      create: Math.min(p.created, POINTS.createMax) * POINTS.create,
      followers: p.followers.size * POINTS.follower,
    };
    const points = breakdown.firstBuy + breakdown.buys + breakdown.hold + breakdown.create + breakdown.followers;
    if (points <= 0) continue;
    rows.push({
      address: address as Address,
      points,
      rank: 0,
      buys: p.buys,
      holdDays: Math.floor(holdDays * 10) / 10,
      created: p.created,
      followers: p.followers.size,
      breakdown,
    });
  }
  rows.sort((a, b) => b.points - a.points || a.address.localeCompare(b.address));
  rows.forEach((r, i) => (r.rank = i + 1));
  return { rows, updatedAt: headT, wallets: rows.length };
}
