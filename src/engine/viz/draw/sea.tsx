/** Series 007 pictures: `fishing` (casting into a sea of huge numbers for a prime) and `city` (a night city: counts per district, not names per house). */
import React from "react";
import { mix } from "../../lib/color";
import { clamp, f2 } from "../../lib/math";
import { rand } from "../../lib/seed";
import type { CityP, FishingP } from "../paramsPrimes";
import { phase, Txt, type DrawProps } from "./common";

const digits = (seed: string, k: number, n: number) => {
  let s = String(1 + Math.floor(rand(seed, `${k}:0`) * 9));
  for (let i = 1; i < n - 1; i++) s += String(Math.floor(rand(seed, `${k}:${i}`) * 10));
  return s + String([1, 3, 7, 9][Math.floor(rand(seed, `${k}:end`) * 4)]);
};

/** A line drops into rows of drifting digits and pulls one number up; a quick test says prime or not. */
export const Fishing: React.FC<DrawProps<FishingP> & { fs: number }> = ({ p, w, h, theme, reveal, t, fontFamily, unit, fs }) => {
  const sw = theme.stroke * unit;
  const sea = h * 0.48;
  const k = Math.floor(p.casts);
  const u = p.casts - k; // 0…1 within the current cast: drop (0–0.4), pull (0.4–0.8), verdict (0.8–1)
  const drop = phase(u, 0, 0.4);
  const pull = phase(u, 0.4, 0.8);
  const hookY = sea - h * 0.12 + (h * 0.42) * drop * (1 - pull);
  const rodX = w * 0.5;
  const isPrime = k + 1 === p.prime;
  const caught = p.casts >= 0.4 && u >= 0.4;
  const verdict = phase(u, 0.8, 1);
  const done = Math.min(k, p.prime);
  const amber = theme.highlight;
  const rows = 6;
  return (
    <g opacity={phase(reveal, 0, 0.5)}>
      <rect x={0} y={f2(sea)} width={f2(w)} height={f2(h - sea)} fill={theme.a[0]} opacity={0.06} />
      {Array.from({ length: rows }, (_, r) => {
        const y = sea + ((h - sea) / rows) * (r + 0.6);
        const drift = ((t * (12 + r * 5) * (r % 2 ? 1 : -1)) % (w * 0.5));
        return (
          <Txt key={r} x={w / 2 + drift} y={y} size={(h - sea) / (rows * 1.6)} color={theme.ink} halo={theme.paper} role="digits" fontFamily={fontFamily} opacity={0.12 + 0.05 * r}>
            {Array.from({ length: 3 }, (_, i) => digits(p.seed, r * 10 + i, p.digits)).join("   ")}
          </Txt>
        );
      })}
      <line x1={f2(rodX)} y1={0} x2={f2(rodX)} y2={f2(hookY)} stroke={theme.ink} strokeWidth={f2(sw * 0.35)} opacity={0.7} />
      <path d={`M ${f2(rodX)} ${f2(hookY)} q 0 ${f2(sw * 3)} ${f2(-sw * 2.4)} ${f2(sw * 2.4)}`} fill="none" stroke={theme.ink} strokeWidth={f2(sw * 0.5)} strokeLinecap="round" />
      {p.casts > 0 && caught ? (
        <g>
          <Txt x={rodX} y={hookY + fs * 1.4} size={fs * 0.95} color={verdict > 0 && isPrime ? amber : theme.ink} halo={theme.paper} role="digits" fontFamily={fontFamily}>{digits(p.seed, 100 + k, p.digits)}</Txt>
          {verdict > 0 ? (
            <Txt x={rodX} y={hookY + fs * 2.7} size={fs * 0.9} color={isPrime ? theme.truth : theme.myth} halo={theme.paper} role="hand" fontFamily={fontFamily} opacity={verdict}>
              {isPrime ? "prime! keep it" : "not prime: throw it back"}
            </Txt>
          ) : null}
        </g>
      ) : null}
      <Txt x={w * 0.96} y={fs * 0.9} size={fs * 0.8} color={theme.muted} halo={theme.paper} anchor="end" role="digits" fontFamily={fontFamily}>{`casts: ${done + (caught ? 1 : 0)}`}</Txt>
    </g>
  );
};

/** A skyline whose districts glow with head counts; zoom into one street and every window is dark: you can't see who lives at No. 42. */
export const City: React.FC<DrawProps<CityP> & { fs: number }> = ({ p, w, h, theme, reveal, t, fontFamily, unit, fs }) => {
  const sw = theme.stroke * unit;
  const z = clamp(p.zoom, 0, 1);
  const scale = 1 + z * 3.2;
  const n = p.districts.length;
  const dw = w / n;
  const ground = h * 0.98;
  const amber = theme.highlight;
  const focusX = dw * 1.5;
  const buildings: React.ReactNode[] = [];
  const labels: React.ReactNode[] = [];
  p.districts.forEach((count, d) => {
    const hue = [amber, theme.a[0], theme.truth, theme.a[3], theme.myth, amber][d % 6]!;
    for (let b = 0; b < 5; b++) {
      const bw = dw / 5.6;
      const bx = d * dw + dw * 0.05 + b * (dw / 5.2);
      const bh = h * (0.3 + 0.36 * rand(p.seed, `${d}:${b}`));
      buildings.push(<rect key={`b${d}:${b}`} x={f2(bx)} y={f2(ground - bh)} width={f2(bw)} height={f2(bh)} fill={mix(theme.paper, hue, 0.12)} stroke={mix(hue, theme.paper, 0.4)} strokeWidth={f2(sw * 0.2)} />);
      for (let r = 0; r < Math.floor(bh / (h * 0.05)); r++)
        for (let c = 0; c < 2; c++) {
          const lit = rand(p.seed, `${d}:${b}:${r}:${c}`) > 0.45;
          buildings.push(<rect key={`w${d}:${b}:${r}:${c}`} x={f2(bx + bw * (0.18 + c * 0.42))} y={f2(ground - bh + h * 0.02 + r * h * 0.05)} width={f2(bw * 0.24)} height={f2(h * 0.025)} fill={hue} opacity={lit ? (0.55 + 0.25 * Math.sin(t + r + c)) * (1 - z) + 0.04 : 0.04} />);
        }
    }
    labels.push(
      <g key={`l${d}`} opacity={1 - phase(z, 0, 0.4)}>
        <circle cx={f2(d * dw + dw / 2)} cy={f2(h * 0.14)} r={f2(dw * 0.3)} fill={hue} opacity={0.08} />
        <Txt x={d * dw + dw / 2} y={h * 0.14} size={fs * 1.1} color={hue} halo={theme.paper} role="digits" fontFamily={fontFamily}>{count}</Txt>
        <Txt x={d * dw + dw / 2} y={h * 0.22} size={fs * 0.55} color={theme.muted} halo={theme.paper} fontFamily={fontFamily}>people</Txt>
      </g>,
    );
  });
  const hx = focusX + dw * 0.05 + 2 * (dw / 5.2) + dw / 11.2;
  return (
    <g opacity={phase(reveal, 0, 0.5)}>
      <defs>
        <clipPath id={`city-${p.seed}`}>
          <rect x={0} y={0} width={f2(w)} height={f2(h)} />
        </clipPath>
      </defs>
      <g clipPath={`url(#city-${p.seed})`}>
        <g transform={`translate(${f2(w / 2)} ${f2(h * 0.6)}) scale(${f2(scale)}) translate(${f2(-(w / 2 + (hx - w / 2) * z))} ${f2(-h * 0.6)})`}>{buildings}</g>
      </g>
      {labels}
      {z > 0.6 ? (
        <g opacity={phase(z, 0.6, 1)}>
          <Txt x={w / 2} y={h * 0.18} size={fs * 1.1} color={theme.ink} halo={theme.paper} role="title" fontFamily={fontFamily}>{p.house}</Txt>
          <Txt x={w / 2} y={h * 0.34} size={fs * 2.4} color={amber} halo={theme.paper} role="hand" fontFamily={fontFamily}>?</Txt>
        </g>
      ) : null}
    </g>
  );
};
