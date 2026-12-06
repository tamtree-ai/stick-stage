/** Multiply vs un-multiply: `factor` (guess primes until one divides; or a number splitting into prime bricks) and `sudoku` (check vs solve). */
import React from "react";
import { mix } from "../../lib/color";
import { clamp, f2 } from "../../lib/math";
import { rand } from "../../lib/seed";
import type { FactorP, SudokuP } from "../paramsPrimes";
import { phase, Txt, type DrawProps } from "./common";

/** Primes up to `max`, in order. */
export const primesUpTo = (max: number): number[] => {
  const out: number[] = [];
  for (let k = 2; k <= max; k++) if (out.every((q) => q * q > k || k % q !== 0)) out.push(k);
  return out;
};

/** Prime factors of n, smallest first, with repeats (12 → 2, 2, 3). */
export const primeFactors = (n: number): number[] => {
  const out: number[] = [];
  let m = n;
  for (let q = 2; q * q <= m; q++) while (m % q === 0) { out.push(q); m /= q; }
  if (m > 1) out.push(m);
  return out;
};

const grouped = (n: number) => n.toLocaleString("en-GB");

const Search: React.FC<DrawProps<FactorP> & { fs: number }> = ({ p, w, h, theme, fontFamily, reveal, t, unit, fs }) => {
  const sw = theme.stroke * unit;
  const [small, ...rest] = primeFactors(p.n);
  const other = rest.reduce((a, b) => a * b, 1);
  const list = primesUpTo(small ?? 2);
  const found = p.tries >= list.length;
  const tried = Math.min(p.tries, list.length);
  const cols = Math.min(8, list.length);
  const rows = Math.ceil(list.length / cols);
  const top = h * 0.24;
  const meterH = p.meter ? h * 0.2 : 0;
  const gridH = h - top - meterH - h * 0.04;
  const cell = Math.min(w / cols, gridH / rows);
  const ox = (w - cell * cols) / 2;
  const amber = theme.highlight;
  const head = found ? `${grouped(p.n)} = ${small} × ${other}` : `${grouped(p.n)} = ? × ?`;
  return (
    <g opacity={phase(reveal, 0, 0.4)}>
      <Txt fontFamily={fontFamily} x={w / 2} y={top * 0.45} size={Math.min(fs * 2.2, top * 0.6)} color={found ? amber : theme.ink} halo={theme.paper} role="digits">{head}</Txt>
      {list.map((q, i) => {
        const on = clamp(tried - i, 0, 1);
        if (on <= 0) return null;
        const cx = ox + (i % cols) * cell + cell / 2;
        const cy = top + Math.floor(i / cols) * cell + cell / 2;
        const hit = found && i === list.length - 1;
        const col = hit ? amber : theme.muted;
        const s = cell * 0.4 * (0.6 + 0.4 * on);
        return (
          <g key={q} opacity={on}>
            <rect x={f2(cx - s)} y={f2(cy - s)} width={f2(s * 2)} height={f2(s * 2)} rx={f2(s * 0.35)} fill={hit ? mix(amber, "#000000", 0.55) : mix(theme.paper, theme.ink, 0.08)} stroke={col} strokeWidth={f2(sw * (hit ? 0.9 : 0.4))} />
            <Txt fontFamily={fontFamily} x={cx} y={cy} size={s * 0.95} color={hit ? amber : theme.ink} halo={theme.paper} role="digits" opacity={hit ? 1 : 0.6}>{String(q)}</Txt>
            {!hit ? <line x1={f2(cx - s * 0.75)} y1={f2(cy + s * 0.75)} x2={f2(cx + s * 0.75)} y2={f2(cy - s * 0.75)} stroke={theme.myth} strokeWidth={f2(sw * 0.45)} opacity={0.7} strokeLinecap="round" /> : null}
            {hit ? <circle cx={f2(cx)} cy={f2(cy)} r={f2(s * (1.5 + 0.15 * Math.sin(t * 5)))} fill="none" stroke={amber} strokeWidth={f2(sw * 0.6)} opacity={0.7} /> : null}
          </g>
        );
      })}
      {p.meter ? (
        <g transform={`translate(0 ${f2(h - meterH)})`}>
          <Txt fontFamily={fontFamily} x={w * 0.14} y={meterH * 0.5} size={fs * 0.7} color={mix(theme.a[0], theme.ink, 0.3)} halo={theme.paper} anchor="end">colder</Txt>
          <Txt fontFamily={fontFamily} x={w * 0.86} y={meterH * 0.5} size={fs * 0.7} color={theme.myth} halo={theme.paper} anchor="start">warmer</Txt>
          <rect x={f2(w * 0.17)} y={f2(meterH * 0.42)} width={f2(w * 0.66)} height={f2(meterH * 0.16)} rx={f2(meterH * 0.08)} fill={mix(theme.paper, theme.ink, 0.12)} />
          <line x1={f2(w / 2 + Math.sin(t * 9) * sw * 0.2)} y1={f2(meterH * 0.25)} x2={f2(w / 2 + Math.sin(t * 9) * sw * 0.2)} y2={f2(meterH * 0.75)} stroke={theme.ink} strokeWidth={f2(sw * 0.8)} strokeLinecap="round" />
          <Txt fontFamily={fontFamily} x={w / 2} y={meterH * 0.95} size={fs * 0.62} color={theme.muted} halo={theme.paper}>{`tries: ${Math.floor(tried)}`}</Txt>
        </g>
      ) : null}
    </g>
  );
};

const Bricks: React.FC<DrawProps<FactorP> & { fs: number }> = ({ p, w, h, theme, fontFamily, reveal, unit, fs }) => {
  const sw = theme.stroke * unit;
  const parts = primeFactors(p.n);
  const s = clamp(p.split, 0, 1);
  const bh = h * 0.34;
  const gap = w * 0.05;
  const bw = Math.min(w * 0.22, (w - gap * (parts.length + 1)) / parts.length);
  const total = parts.length * bw + (parts.length - 1) * gap;
  const amber = theme.highlight;
  const whole = 1 - phase(s, 0, 0.4);
  return (
    <g opacity={phase(reveal, 0, 0.4)}>
      <g opacity={whole}>
        <rect x={f2(w / 2 - total / 2)} y={f2(h / 2 - bh / 2)} width={f2(total)} height={f2(bh)} rx={f2(bh * 0.14)} fill={mix(theme.paper, theme.ink, 0.1)} stroke={theme.ink} strokeWidth={f2(sw * 0.5)} />
        <Txt fontFamily={fontFamily} x={w / 2} y={h / 2} size={bh * 0.55} color={theme.ink} halo={theme.paper} role="digits">{grouped(p.n)}</Txt>
      </g>
      {parts.map((q, i) => {
        const x = w / 2 - total / 2 + i * (bw + gap);
        const drop = (1 - phase(s, 0.2, 1)) * bh * 0.2;
        const on = phase(s, 0.2 + i * 0.1, 0.6 + i * 0.1);
        return (
          <g key={i} opacity={on}>
            <rect x={f2(x)} y={f2(h / 2 - bh / 2 + drop)} width={f2(bw)} height={f2(bh)} rx={f2(bh * 0.14)} fill={mix(amber, "#000000", 0.55)} stroke={amber} strokeWidth={f2(sw * 0.7)} />
            <Txt fontFamily={fontFamily} x={x + bw / 2} y={h / 2 + drop} size={bh * 0.5} color={amber} halo={theme.paper} role="digits">{String(q)}</Txt>
            {i > 0 ? <Txt fontFamily={fontFamily} x={x - gap / 2} y={h / 2} size={fs * 1.2} color={theme.muted} halo={theme.paper}>×</Txt> : null}
          </g>
        );
      })}
      <Txt fontFamily={fontFamily} x={w / 2} y={h * 0.9} size={fs * 0.8} color={theme.muted} halo={theme.paper} opacity={phase(s, 0.7, 1)}>{`${grouped(p.n)} = ${parts.join(" × ")}`}</Txt>
    </g>
  );
};

export const Factor: React.FC<DrawProps<FactorP> & { fs: number }> = (props) =>
  props.p.mode === "bricks" ? <Bricks {...props} /> : <Search {...props} />;

/** A valid filled grid: the classic shifted pattern, digits relabelled by the seed. */
const grid = (seed: string): number[][] => {
  const perm = Array.from({ length: 9 }, (_, i) => i + 1).sort((a, b) => rand(seed, a) - rand(seed, b));
  return Array.from({ length: 9 }, (_, r) => Array.from({ length: 9 }, (_, c) => perm[((r * 3 + Math.floor(r / 3) + c) % 9)]!));
};

export const Sudoku: React.FC<DrawProps<SudokuP>> = ({ p, w, h, theme, fontFamily, reveal, unit }) => {
  const sw = theme.stroke * unit;
  const size = Math.min(w, h) * 0.96;
  const ox = (w - size) / 2;
  const oy = (h - size) / 2;
  const c = size / 9;
  const g = grid(p.seed);
  const units = p.check * 27;
  const unitOn = (k: number) => clamp(units - k, 0, 1);
  const cells: React.ReactNode[] = [];
  for (let r = 0; r < 9; r++)
    for (let col = 0; col < 9; col++) {
      const order = rand(p.seed, `o${r}:${col}`);
      const on = clamp((p.fill - order * 0.9) / 0.1, 0, 1);
      const green = Math.max(unitOn(r), unitOn(9 + col), unitOn(18 + Math.floor(r / 3) * 3 + Math.floor(col / 3)));
      if (green > 0) cells.push(<rect key={`g${r}:${col}`} x={f2(ox + col * c)} y={f2(oy + r * c)} width={f2(c)} height={f2(c)} fill={theme.truth} opacity={0.18 * green} />);
      if (on > 0) cells.push(<Txt fontFamily={fontFamily} key={`n${r}:${col}`} x={ox + col * c + c / 2} y={oy + r * c + c / 2} size={c * 0.58} color={theme.ink} halo={theme.paper} role="digits" opacity={on}>{String(g[r]![col])}</Txt>);
    }
  return (
    <g opacity={phase(reveal, 0, 0.5)}>
      <rect x={f2(ox)} y={f2(oy)} width={f2(size)} height={f2(size)} rx={f2(c * 0.15)} fill={mix(theme.paper, "#000000", 0.2)} opacity={0.8} />
      {cells}
      {Array.from({ length: 10 }, (_, i) => (
        <g key={i}>
          <line x1={f2(ox + i * c)} y1={f2(oy)} x2={f2(ox + i * c)} y2={f2(oy + size)} stroke={theme.ink} strokeWidth={f2(sw * (i % 3 === 0 ? 0.7 : 0.25))} opacity={i % 3 === 0 ? 0.8 : 0.35} />
          <line x1={f2(ox)} y1={f2(oy + i * c)} x2={f2(ox + size)} y2={f2(oy + i * c)} stroke={theme.ink} strokeWidth={f2(sw * (i % 3 === 0 ? 0.7 : 0.25))} opacity={i % 3 === 0 ? 0.8 : 0.35} />
        </g>
      ))}
    </g>
  );
};
