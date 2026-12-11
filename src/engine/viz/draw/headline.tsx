/**
 * `headline`: huge title text that flies in from off screen and out the other side (series 009 hook).
 * A pure function of `fly` / `out` (tween them). The travel is the whole frame width or height, so
 * at `fly: 0` the word is fully off screen.
 */
import React from "react";
import { clamp, f2 } from "../../lib/math";
import type { HeadlineP } from "../paramsNyos";
import { posterFont } from "../../text/fonts";
import { Txt, type DrawProps } from "./common";

/** easeOutCubic: fast in, settles on its mark. */
const settle = (x: number) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
const easeIn = (x: number) => Math.pow(clamp(x, 0, 1), 2);

export const Headline: React.FC<DrawProps<HeadlineP>> = ({ p, w, h, unit, fontFamily }) => {
  if (p.fly <= 0 || p.out >= 1) return null;
  const [ux, uy] = ({ left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1] } as const)[p.from];
  // The travel is a whole frame, so the landing bounce is a fixed small share: it hits, never runs off.
  const bounce = Math.sin(Math.PI * clamp((p.fly - 0.7) / 0.3, 0, 1)) * 0.012;
  const inK = 1 - settle(p.fly) - bounce;
  const outK = easeIn(p.out);
  // The long side of the frame is 1920 reference px; travelling that far clears any edge.
  const travel = Math.max(w, h, 1920 * unit) * 1.15;
  const travelX = travel;
  const travelY = travel;
  const dx = (ux * inK - ux * outK) * travelX;
  const dy = (uy * inK - uy * outK) * travelY;
  // Fit the width: a bold display cap is about 0.68 em wide, so long words shrink rather than run off the frame.
  // Big Shoulders Black caps run about 0.5 em wide (condensed), so a poster title can be larger in the same width.
  const poster = p.face === "poster";
  const capW = poster ? 0.52 : 0.68;
  const size = Math.min(h * p.size, (w * 0.94) / (Math.max(1, p.text.length) * capW));
  const barW = Math.min(w, size * (poster ? 0.5 : 0.62) * p.text.length + size * 0.6);
  return (
    <g transform={`translate(${f2(dx)} ${f2(dy)}) rotate(${f2(p.tilt)} ${f2(w / 2)} ${f2(h / 2)})`}>
      {p.bar ? <rect x={f2((w - barW) / 2)} y={f2(h / 2 - size * 0.62)} width={f2(barW)} height={f2(size * 1.16)} rx={f2(size * 0.12)} fill={p.bar} /> : null}
      {poster ? (
        <text x={f2(w / 2)} y={f2(h / 2 + size * 0.02)} fontSize={f2(size)} fontFamily={posterFont(fontFamily ?? "sans-serif")} fontWeight={900} textAnchor="middle" dominantBaseline="middle" fill={p.color} style={{ letterSpacing: "0.01em", filter: `drop-shadow(0 ${f2(size * 0.04)}px ${f2(size * 0.12)}px rgba(0,0,0,0.6))` }}>
          {p.text}
        </text>
      ) : (
        <Txt x={w / 2} y={h / 2 + size * 0.34} size={size} color={p.color} halo={p.bar ?? "#0b0d18"} anchor="middle" weight={900} role="title" fontFamily={fontFamily}>
          {p.text}
        </Txt>
      )}
    </g>
  );
};
