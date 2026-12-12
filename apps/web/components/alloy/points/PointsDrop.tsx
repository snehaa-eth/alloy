"use client";

/**
 * Points hero sculpture: one liquid-metal pebble that keeps growing. Every few seconds a small drop falls in
 * (a "+N" readout floats up as it lands), so the page shows what points are: little actions melting into one
 * form. Size grows gently with the viewer's points. Reduced motion: the pebble, still.
 */
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useMetalRegion } from "../metal/MetalCanvas";
import { bump, clamp, lerp, ss } from "../metal/math";
import type { Drop } from "../metal/shape";
import { pourFrame, surfaceTop } from "../metal/actions";

const LOOP = 3.6; // seconds per falling drop
const GAINS = ["+10", "+2", "+100", "+10", "+5", "+50", "+10", "+2"];

export function PointsDrop({ points = 0, className }: { points?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pop, setPop] = useState<{ k: number; label: string } | null>(null);
  const lastLoop = useRef(-1);
  // pebble radius: 0.9 → 1.25 as points grow (log, so whales don't fill the screen)
  const target = 0.9 + Math.min(0.35, Math.log10(1 + Math.max(0, points)) * 0.11);
  const st = useRef({
    base: { p: [0, -0.15, 0], r: target, c: [0.93, 0.9, 0.87] } as Drop,
    pour: { p: [0, 5, 0], r: 0, c: [0.89, 0.61, 0.43] } as Drop,
  });

  const supported = useMetalRegion(ref, ({ rect, T, dt, mouse, reduced, phone }) => {
    const s = st.current;
    const B = s.base;
    const loop = Math.floor(T / LOOP);
    const u = reduced ? 0 : (T % LOOP) / LOOP;
    // each landed drop adds a hair of size, then settles back toward the target
    const swell = reduced ? 0 : bump(0.55, 0.95, u) * 0.05;
    B.r = lerp(B.r, target + swell, 1 - Math.pow(0.002, dt));
    B.p = [Math.sin(T * 0.4) * 0.04 + mouse[0] * 0.06, -0.15 + Math.sin(T * 0.7) * 0.04, 0];

    if (!reduced && loop !== lastLoop.current) {
      lastLoop.current = loop;
      // the readout appears as the drop lands (≈ 45% into the loop)
      const label = GAINS[loop % GAINS.length];
      setTimeout(() => setPop({ k: loop, label }), LOOP * 450);
    }

    const P = s.pour;
    let k2 = 0.3;
    let tail: { i: number; p: [number, number, number]; r: number } | null = null;
    if (!reduced && u < 0.85) {
      const pu = u / 0.85;
      const top = surfaceTop([B], 0.05, 0.2, 0.6);
      const pr = pourFrame(pu, { x: 0.05 + Math.sin(loop * 2.1) * 0.25, z: 0.2, y0: 3.2, top, yc: top - 0.3, r: 0.17 });
      P.p = pr.drop.p;
      P.r = pr.drop.r * ss(0, 0.06, pu);
      k2 = pr.k2;
      if (pr.tail && P.r > 0.005) tail = { i: 1, p: pr.tail.p, r: pr.tail.r * ss(0, 0.06, pu) };
    } else P.r = 0;

    const aspect = rect.width / Math.max(rect.height, 1);
    const cz = (phone ? 4.3 : 3.9) / Math.min(1, aspect);
    return {
      cam: { ro: [mouse[0] * 0.3, 0.3 + mouse[1] * 0.2, cz], ta: [0, 0.05, 0], tan: 0.42 },
      drops: [B, P],
      o: {
        t: T,
        n: 1,
        k: 0.5,
        k2,
        tail,
        wob: 1,
        rip: reduced ? 0 : bump(0.4, 0.75, u) * 0.6,
        shim: reduced ? 0 : bump(0.42, 0.7, u) * 0.9,
        shimPos: lerp(-2.2, 2.2, clamp((u - 0.42) / 0.3)),
      },
    };
  });

  // clear the readout after it floats away
  useEffect(() => {
    if (!pop) return;
    const t = setTimeout(() => setPop((p) => (p?.k === pop.k ? null : p)), 1400);
    return () => clearTimeout(t);
  }, [pop]);

  return (
    <div ref={ref} className={cn("relative", className)} aria-hidden>
      {supported === false && <span className="a-metal-fallback" />}
      {pop && (
        <span key={pop.k} className="pts-pop num pointer-events-none absolute left-1/2 top-[14%] z-10 font-display text-[34px] font-normal text-[#E39B6E] [text-shadow:0_2px_18px_rgba(0,0,0,0.9)]">
          {pop.label}
        </span>
      )}
    </div>
  );
}
