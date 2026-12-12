import type { Metadata } from "next";
import { getBaskets } from "@/lib/data";
import { getPointsBoard, type PointsBoard } from "@/lib/points";
import { PointsScreen } from "@/components/alloy/screens/PointsScreen";

export const metadata: Metadata = { title: "Points" };

export default async function PointsPage() {
  let board: PointsBoard = { rows: [], updatedAt: 0, wallets: 0 };
  try {
    board = await getPointsBoard(await getBaskets());
  } catch (e) {
    console.error("[points] board failed:", e instanceof Error ? e.message : e);
  }
  return <PointsScreen board={board} />;
}

/** Live chain data: re-read at most every 60s. */
export const revalidate = 60;
