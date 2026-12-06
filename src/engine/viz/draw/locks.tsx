/** Number locks: `modclock` (clock maths: powers wrap round a dial) and `padlock` (a lock built of digits). */
import React from "react";
import { mix } from "../../lib/color";
import { clamp, f2 } from "../../lib/math";
import { rand } from "../../lib/seed";
import type { ModClockP, PadlockP } from "../paramsPrimes";
import { resolveColor } from "../theme";
import { phase, Txt, type DrawProps } from "./common";

const TAU = Math.PI * 2;
const mod = (a: number, n: number) => ((a % n) + n) % n;

/** The cycle of base^k mod n from k = 1 until it repeats (at most n steps). */
export const powerCycle = (base: number, n: number): number[] => {
  const out: number[] = [];
  let v = mod(base, n);
  const seen = new Set<number>();
  while (!seen.has(v) && out.length < n) {
    seen.add(v);
    out.push(v);
    v = mod(v * base, n);
  }
  return out;
};

/** A line of seeded digits (the wall), stable per row. */
const digitRow = (seed: string, row: number, len: number) =>
  Array.from({ length: len }, (_, i) => String(Math.floor(rand(seed, `${row}:${i}`) * 10))).join("");

export const ModClock: React.FC<DrawProps<ModClockP> & { fs: number }> = ({ p, w, h, theme, reveal, t, unit, fontFamily, fs }) => {
  const sw = theme.stroke * unit;
  const cx = w / 2;
  const cy = h / 2;
  const R = Math.min(w, h) * 0.44;
  const n = p.hours;
  const ang = (hour: number) => (hour / n) * TAU - Math.PI / 2;
  const at = (hour: number, r: number) => ({ x: cx + Math.cos(ang(hour)) * r, y: cy + Math.sin(ang(hour)) * r });
  const amber = theme.highlight;
  const dial = clamp(1 - p.wall * 1.4, 0, 1) * phase(reveal, 0, 0.5);
  const numR = R * 0.82;
  const numSize = Math.min(R * 0.16, ((TAU * numR) / n) * 0.52);
  const label = (k: number) => (k === 0 && n === 12 ? "12" : String(k));
  // The trail: the hours just swept, brightest at the hand.
  const trail = Math.min(p.trail, n * 0.999);
  const trailPath = (() => {
    if (trail <= 0.01) return "";
    const a0 = ang(p.hand - trail);
    const a1 = ang(p.hand);
    const r = R * 0.97;
    const large = trail / n > 0.5 ? 1 : 0;
    return `M ${f2(cx + Math.cos(a0) * r)} ${f2(cy + Math.sin(a0) * r)} A ${f2(r)} ${f2(r)} 0 ${large} 1 ${f2(cx + Math.cos(a1) * r)} ${f2(cy + Math.sin(a1) * r)}`;
  })();
  const laps = Math.floor(p.trail / n);
  const tip = at(p.hand, R * 0.7);
  const cycle = powerCycle(p.base, n);
  const shown = p.rhythm * cycle.length;
  const rhythmPts = cycle.map((v) => at(v, R * 0.62));
  return (
    <g>
      {p.wall > 0 ? (
        <g opacity={clamp(p.wall * 1.3, 0, 1)}>
          {Array.from({ length: 18 }, (_, row) => {
            const size = h / 22;
            const len = Math.ceil(w / (size * 0.62));
            const glow = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.8 + row * 0.9));
            return (
              <Txt fontFamily={fontFamily} key={row} x={w / 2} y={h * 0.06 + row * (h / 19.5)} size={size} color={mix(amber, theme.ink, 0.25)} halo={theme.paper} role="digits" opacity={0.25 + 0.55 * glow}>
                {digitRow(p.seed, row, len)}
              </Txt>
            );
          })}
          <Txt fontFamily={fontFamily} x={w / 2} y={h / 2} size={fs * 2.1} color={theme.ink} halo={theme.paper} role="title" opacity={phase(p.wall, 0.5, 1)}>
            {p.wallLabel}
          </Txt>
        </g>
      ) : null}
      <g opacity={dial}>
        <circle cx={f2(cx)} cy={f2(cy)} r={f2(R * 1.06)} fill={amber} opacity={0.06 + 0.03 * Math.sin(t * 1.4)} />
        <circle cx={f2(cx)} cy={f2(cy)} r={f2(R)} fill={mix(theme.paper, "#000000", 0.25)} opacity={0.85} />
        <circle cx={f2(cx)} cy={f2(cy)} r={f2(R)} fill="none" stroke={mix(theme.ink, theme.paper, 0.55)} strokeWidth={f2(sw * 0.7)} />
        {Array.from({ length: n }, (_, k) => {
          const a = at(k, R * 0.95);
          const b = at(k, R * 0.9);
          return <line key={`t${k}`} x1={f2(a.x)} y1={f2(a.y)} x2={f2(b.x)} y2={f2(b.y)} stroke={theme.muted} strokeWidth={f2(sw * 0.35)} strokeLinecap="round" />;
        })}
        {trailPath ? <path d={trailPath} fill="none" stroke={amber} strokeWidth={f2(sw * 2.2)} strokeLinecap="round" opacity={0.85} /> : null}
        {laps > 0 ? (
          <Txt fontFamily={fontFamily} x={cx} y={cy + R * 1.17} size={fs * 0.75} color={amber} halo={theme.paper} role="digits">{`${laps} time${laps === 1 ? "" : "s"} round`}</Txt>
        ) : null}
        {p.marks.map((m, i) => {
          const q = at(m.at, numR);
          const col = resolveColor(theme, m.color, amber);
          const o = at(m.at, R * 1.18);
          return (
            <g key={`m${i}`}>
              <circle cx={f2(q.x)} cy={f2(q.y)} r={f2(numSize * 0.95)} fill={col} opacity={0.22} />
              <circle cx={f2(q.x)} cy={f2(q.y)} r={f2(numSize * 0.95)} fill="none" stroke={col} strokeWidth={f2(sw * 0.7)} />
              {m.label ? <Txt fontFamily={fontFamily} x={o.x} y={o.y} size={fs * 0.72} color={col} halo={theme.paper} anchor={o.x > cx + 2 ? "start" : o.x < cx - 2 ? "end" : "middle"}>{m.label}</Txt> : null}
            </g>
          );
        })}
        {Array.from({ length: n }, (_, k) => {
          const q = at(k, numR);
          const hot = mod(Math.round(p.hand), n) === k && p.hand > 0;
          return (
            <Txt fontFamily={fontFamily} key={`n${k}`} x={q.x} y={q.y} size={numSize} color={hot ? amber : theme.ink} halo={theme.paper} role="digits" opacity={hot ? 1 : 0.82}>
              {label(k)}
            </Txt>
          );
        })}
        {shown > 0 ? (
          <g>
            {rhythmPts.slice(0, Math.ceil(shown) + 1).map((q, i, arr) => {
              if (i === 0) return null;
              const prev = arr[i - 1]!;
              const part = clamp(shown - (i - 1), 0, 1);
              const end = i === cycle.length ? rhythmPts[0]! : q;
              const x2 = prev.x + (end.x - prev.x) * part;
              const y2 = prev.y + (end.y - prev.y) * part;
              return <line key={`r${i}`} x1={f2(prev.x)} y1={f2(prev.y)} x2={f2(x2)} y2={f2(y2)} stroke={theme.a[0]} strokeWidth={f2(sw * 0.8)} strokeLinecap="round" opacity={0.9} />;
            })}
            {rhythmPts.map((q, i) =>
              i < shown + 1 ? <circle key={`d${i}`} cx={f2(q.x)} cy={f2(q.y)} r={f2(sw * (1.3 + 0.4 * Math.sin(t * 4 + i)))} fill={theme.a[0]} /> : null,
            )}
          </g>
        ) : null}
        <line x1={f2(cx)} y1={f2(cy)} x2={f2(tip.x)} y2={f2(tip.y)} stroke={amber} strokeWidth={f2(sw * 1.3)} strokeLinecap="round" />
        <circle cx={f2(cx)} cy={f2(cy)} r={f2(sw * 2)} fill={amber} />
        {p.center ? (
          <Txt fontFamily={fontFamily} x={cx} y={cy - (p.sub ? R * 0.1 : 0) + R * 0.28} size={Math.min(R * 0.24, (R * 1.3) / Math.max(4, p.center.length * 0.62))} color={theme.ink} halo={theme.paper} role="digits">
            {p.center}
          </Txt>
        ) : null}
        {p.sub ? <Txt fontFamily={fontFamily} x={cx} y={cy + R * 0.38} size={R * 0.1} color={theme.muted} halo={theme.paper}>{p.sub}</Txt> : null}
      </g>
    </g>
  );
};

const PRIMES = "2 3 5 7 11 13 17 19 23 29 31 37 41 43 47 53 59 61 67 71 73 79 83 89 97";

/** The browser padlock, its body built of glowing digits that can resolve into the primes. */
export const Padlock: React.FC<DrawProps<PadlockP>> = ({ p, w, h, theme, fontFamily, reveal, t, unit }) => {
  const sw = theme.stroke * unit;
  const col = resolveColor(theme, p.color, theme.highlight);
  const bw = Math.min(w * 0.8, h * 0.62);
  const bh = bw * 0.78;
  const bx = (w - bw) / 2;
  const by = h - bh - h * 0.04;
  const shW = bw * 0.62;
  const shTh = bw * 0.11;
  const shH = bw * 0.52;
  const rattle = p.rattle > 0 && p.rattle < 1 ? Math.sin(p.rattle * Math.PI * 8) * (1 - p.rattle) * bw * 0.04 : 0;
  const lift = p.open * shH * 0.45;
  const sx = w / 2 - shW / 2 + rattle;
  const sTop = by - shH - lift + Math.abs(rattle) * 0.5;
  const legL = sx + shTh / 2;
  const legR = sx + shW - shTh / 2;
  const r = shW / 2 - shTh / 2;
  const shackle = `M ${f2(legL)} ${f2(by + bh * 0.1)} L ${f2(legL)} ${f2(sTop + r)} A ${f2(r)} ${f2(r)} 0 0 1 ${f2(legR)} ${f2(sTop + r)} L ${f2(legR)} ${f2(by + bh * 0.1 - p.open * shH * 0.7)}`;
  const on = phase(reveal, 0, 0.6);
  const rows = 7;
  const size = bh / (rows + 1.2);
  const cols = Math.floor(bw / (size * 0.64));
  const clip = `padlock-${p.seed}`;
  const pulse = 0.5 + 0.5 * Math.sin(t * 2.2);
  return (
    <g opacity={on}>
      <ellipse cx={f2(w / 2)} cy={f2(by + bh / 2)} rx={f2(bw * 0.85)} ry={f2(bh * 0.9)} fill={col} opacity={0.08 + 0.05 * pulse} />
      <path d={shackle} fill="none" stroke={mix(col, theme.ink, 0.2)} strokeWidth={f2(shTh)} strokeLinecap="round" opacity={0.95} />
      <defs>
        <clipPath id={clip}>
          <rect x={f2(bx)} y={f2(by)} width={f2(bw)} height={f2(bh)} rx={f2(bw * 0.1)} />
        </clipPath>
      </defs>
      <rect x={f2(bx)} y={f2(by)} width={f2(bw)} height={f2(bh)} rx={f2(bw * 0.1)} fill={mix(col, "#000000", 0.25 + 0.55 * p.digits)} />
      <g clipPath={`url(#${clip})`} opacity={p.digits}>
        {Array.from({ length: rows }, (_, row) => {
          const y = by + size * (row + 1.1);
          const digits = digitRow(p.seed, row, cols + 4);
          const primeLine = (PRIMES + " " + PRIMES).slice((row * 7) % 20, (row * 7) % 20 + cols);
          return (
            <g key={row}>
              <Txt fontFamily={fontFamily} x={w / 2} y={y} size={size} color={col} halo={theme.paper} role="digits" opacity={(1 - p.primes) * (0.55 + 0.45 * Math.abs(Math.sin(t * 1.3 + row)))}>{digits.slice(0, cols)}</Txt>
              {p.primes > 0 ? <Txt fontFamily={fontFamily} x={w / 2} y={y} size={size} color={mix(col, "#ffffff", 0.3)} halo={theme.paper} role="digits" opacity={p.primes}>{primeLine}</Txt> : null}
            </g>
          );
        })}
      </g>
      <rect x={f2(bx)} y={f2(by)} width={f2(bw)} height={f2(bh)} rx={f2(bw * 0.1)} fill="none" stroke={col} strokeWidth={f2(sw * 0.8)} opacity={0.8} />
      <circle cx={f2(w / 2)} cy={f2(by + bh * 0.52)} r={f2(bw * 0.07)} fill={theme.paper} stroke={col} strokeWidth={f2(sw * 0.6)} opacity={0.9 * (1 - p.digits * 0.5)} />
    </g>
  );
};
