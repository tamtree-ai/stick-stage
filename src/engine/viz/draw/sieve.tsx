/** `primes`: the sieve of Eratosthenes, and the prime-counting staircase under the smooth curve (the Riemann picture). */
import React from "react";
import { mix } from "../../lib/color";
import { clamp, f2 } from "../../lib/math";
import type { PrimesP } from "../paramsPrimes";
import { phase, Txt, type DrawProps } from "./common";

const MAX = 100000;
let SIEVE: Uint8Array | null = null;
/** 1 where k is prime, for k ≤ 100,000 (built once). */
const isPrime = (): Uint8Array => {
  if (SIEVE) return SIEVE;
  const s = new Uint8Array(MAX + 1).fill(1);
  s[0] = 0;
  s[1] = 0;
  for (let i = 2; i * i <= MAX; i++) if (s[i]) for (let j = i * i; j <= MAX; j += i) s[j] = 0;
  SIEVE = s;
  return s;
};

const smallestFactor = (k: number) => {
  for (let q = 2; q * q <= k; q++) if (k % q === 0) return q;
  return k;
};

const Sieve: React.FC<DrawProps<PrimesP> & { fs: number }> = ({ p, w, h, theme, fontFamily, reveal, t, unit }) => {
  const sw = theme.stroke * unit;
  const prime = isPrime();
  const cols = 10;
  const rows = Math.ceil(p.upto / cols);
  const cell = Math.min(w / cols, h / rows);
  const ox = (w - cell * cols) / 2;
  const oy = (h - cell * rows) / 2;
  const sievers = [2, 3, 5, 7, 11, 13].filter((q) => q * q <= p.upto);
  const stage = p.fill * sievers.length;
  const amber = theme.highlight;
  return (
    <g>
      {Array.from({ length: p.upto }, (_, i) => {
        const k = i + 1;
        const on = phase(reveal, (i / p.upto) * 0.5, (i / p.upto) * 0.5 + 0.3);
        if (on <= 0) return null;
        const cx = ox + (i % cols) * cell + cell / 2;
        const cy = oy + Math.floor(i / cols) * cell + cell / 2;
        const sf = k > 1 && !prime[k] ? sievers.indexOf(smallestFactor(k)) : -1;
        const gone = sf >= 0 ? clamp(stage - sf, 0, 1) : k === 1 ? 1 : 0;
        const isP = !!prime[k];
        const lit = isP ? clamp(stage * 1.2 / sievers.length, 0, 1) : 0;
        const col = isP ? mix(theme.ink, amber, lit) : theme.ink;
        const s = cell * 0.42;
        return (
          <g key={k} opacity={on}>
            {isP && lit > 0 ? <rect x={f2(cx - s)} y={f2(cy - s)} width={f2(s * 2)} height={f2(s * 2)} rx={f2(s * 0.3)} fill={amber} opacity={(0.16 + 0.06 * Math.sin(t * 2 + k)) * lit} /> : null}
            <Txt fontFamily={fontFamily} x={cx} y={cy} size={cell * 0.42} color={col} halo={theme.paper} role="digits" opacity={1 - 0.75 * gone}>{String(k)}</Txt>
            {gone > 0 && k > 1 ? <line x1={f2(cx - s * 0.7)} y1={f2(cy)} x2={f2(cx - s * 0.7 + s * 1.4 * gone)} y2={f2(cy)} stroke={theme.muted} strokeWidth={f2(sw * 0.4)} strokeLinecap="round" /> : null}
          </g>
        );
      })}
    </g>
  );
};

/** The logarithmic integral Li(x) = ∫₂ˣ dt / ln t (offset form), by Simpson's rule. */
const li = (x: number): number => {
  if (x <= 2) return 0;
  const n = 200;
  const hstep = (x - 2) / n;
  let s = 1 / Math.log(2) + 1 / Math.log(x);
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) / Math.log(2 + i * hstep);
  return (s * hstep) / 3;
};

const Stairs: React.FC<DrawProps<PrimesP> & { fs: number }> = ({ p, w, h, theme, fontFamily, reveal, unit, fs }) => {
  const sw = theme.stroke * unit;
  const prime = isPrime();
  const X = clamp(p.x, 10, MAX);
  let count = 0;
  for (let k = 2; k <= X; k++) count += prime[k]!;
  const Y = Math.max(4, li(X) * 1.12, count * 1.12);
  const x0 = w * 0.1;
  const x1 = w * 0.96;
  const y0 = h * 0.9;
  const y1 = h * 0.06;
  const sx = (v: number) => x0 + (v / X) * (x1 - x0);
  const sy = (v: number) => y0 - (v / Y) * (y0 - y1);
  const draw = phase(reveal, 0, 0.8);
  const until = X * draw;
  let d = `M ${f2(sx(0))} ${f2(sy(0))}`;
  let c = 0;
  const step = Math.max(1, Math.floor(X / 2400));
  for (let k = 2; k <= until; k++) {
    if (!prime[k]) continue;
    if (step === 1 || c % step === 0) d += ` L ${f2(sx(k))} ${f2(sy(c))}`;
    c += 1;
    if (step === 1) d += ` L ${f2(sx(k))} ${f2(sy(c))}`;
  }
  d += ` L ${f2(sx(until))} ${f2(sy(c))}`;
  const samples = 120;
  const reach = X * Math.min(draw, p.curve);
  let curve = "";
  for (let i = 0; i <= samples; i++) {
    const v = 2 + ((reach - 2) * i) / samples;
    if (v < 2) continue;
    curve += `${curve ? " L" : "M"} ${f2(sx(v))} ${f2(sy(li(v)))}`;
  }
  const amber = theme.highlight;
  const mint = theme.truth;
  return (
    <g>
      <line x1={f2(x0)} y1={f2(y0)} x2={f2(x1)} y2={f2(y0)} stroke={theme.muted} strokeWidth={f2(sw * 0.5)} />
      <line x1={f2(x0)} y1={f2(y0)} x2={f2(x0)} y2={f2(y1)} stroke={theme.muted} strokeWidth={f2(sw * 0.5)} />
      <path d={d} fill="none" stroke={amber} strokeWidth={f2(sw * (X > 2000 ? 0.9 : 0.7))} strokeLinejoin="round" />
      {curve && p.curve > 0 ? <path d={curve} fill="none" stroke={mint} strokeWidth={f2(sw * 0.7)} strokeDasharray={`${f2(sw * 2)} ${f2(sw * 1.2)}`} opacity={0.95} /> : null}
      <Txt fontFamily={fontFamily} x={x0 + fs * 0.4} y={y1 + fs * 0.4} size={fs * 0.8} color={amber} halo={theme.paper} anchor="start">{`primes counted: ${c.toLocaleString("en-GB")}`}</Txt>
      {p.curve > 0 ? <Txt fontFamily={fontFamily} x={x0 + fs * 0.4} y={y1 + fs * 1.5} size={fs * 0.8} color={mint} halo={theme.paper} anchor="start" opacity={p.curve}>{p.curveLabel}</Txt> : null}
      <Txt fontFamily={fontFamily} x={x1} y={y0 + fs * 0.9} size={fs * 0.7} color={theme.muted} halo={theme.paper} anchor="end" role="digits">{Math.round(X).toLocaleString("en-GB")}</Txt>
      <Txt fontFamily={fontFamily} x={x0} y={y0 + fs * 0.9} size={fs * 0.7} color={theme.muted} halo={theme.paper} role="digits">0</Txt>
    </g>
  );
};

export const PrimesFig: React.FC<DrawProps<PrimesP> & { fs: number }> = (props) =>
  props.p.mode === "stairs" ? <Stairs {...props} /> : <Sieve {...props} />;
