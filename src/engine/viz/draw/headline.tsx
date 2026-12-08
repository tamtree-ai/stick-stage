/**
 * `headline`: huge title text that flies in from off screen and out the other side (series 009 hook).
 * A pure function of `fly` / `out` (tween them). The travel is the whole frame width or height, so
 * at `fly: 0` the word is fully off screen.
 */
import React from "react";
import { clamp, f2 } from "../../lib/math";
import type { HeadlineP } from "../paramsNyos";
import { Txt, type DrawProps } from "./common";

/** easeOutBack: lands with a small overshoot, so the word "hits". */
const back = (x: number) => {
  const k = clamp(x, 0, 1.2);
  const c = 1.9;
  return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2);
};
const easeIn = (x: number) => Math.pow(clamp(x, 0, 1), 2);

export const Headline: React.FC<DrawProps<HeadlineP>> = ({ p, w, h, unit, fontFamily }) => {
  if (p.fly <= 0 || p.out >= 1) return null;
  const [ux, uy] = ({ left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1] } as const)[p.from];
  const inK = 1 - back(p.fly);
  const outK = easeIn(p.out);
  // The long side of the frame is 1920 reference px; travelling that far clears any edge.
  const travel = Math.max(w, h, 1920 * unit) * 1.15;
  const travelX = travel;
  const travelY = travel;
  const dx = (ux * inK - ux * outK) * travelX;
  const dy = (uy * inK - uy * outK) * travelY;
  const size = h * p.size;
  const barW = Math.min(w, size * 0.62 * p.text.length + size * 0.6);
  return (
    <g transform={`translate(${f2(dx)} ${f2(dy)}) rotate(${f2(p.tilt)} ${f2(w / 2)} ${f2(h / 2)})`}>
      {p.bar ? <rect x={f2((w - barW) / 2)} y={f2(h / 2 - size * 0.62)} width={f2(barW)} height={f2(size * 1.16)} rx={f2(size * 0.12)} fill={p.bar} /> : null}
      <Txt x={w / 2} y={h / 2 + size * 0.34} size={size} color={p.color} halo={p.bar ?? "#0b0d18"} anchor="middle" weight={900} role="title" fontFamily={fontFamily}>
        {p.text}
      </Txt>
    </g>
  );
};
