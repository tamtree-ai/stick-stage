/**
 * Series 013 (first pulsar): shared helpers and the `collapse`, `spin` and `beams` views of the `pulsar`
 * figure. Split out of pulsar.tsx to keep each file under ~300 lines.
 */
import React from "react";
import { clamp, f2 } from "../../lib/math";
import { rand } from "../../lib/seed";
import type { PulsarP } from "../paramsPulsar";
import { BM } from "../pulsarGeom";

export const ease = (x: number) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
export const smooth = (a: number, b: number, x: number) => {
  const u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};
export type Pt = [number, number];
export const pts = (a: Pt[]) => a.map(([x, y]) => `${f2(x)},${f2(y)}`).join(" ");

export const CYAN = "#5ef2ff";
export const GREEN = "#2fd35a";
export const GREEN_HI = "#7dff6a";
export const YELLOW = "#ffd166";
export const ORANGE = "#ff8a2a";
export const PAPER = "#f6efd9";
export const INK = "#16161a";

/** Phase 0…1 of the tick (0 = the pulse), and its flash 1 → 0. */
export const tick = (t: number, period: number) => {
  const ph = (((t % period) + period) % period) / period;
  return { ph, flash: Math.exp(-ph * 7) };
};

export type PulsarCtx = {
  p: PulsarP;
  w: number;
  h: number;
  t: number;
  s: number;
  id: string;
  X: (fx: number) => number;
  Y: (fy: number) => number;
  out: React.ReactNode[];
  P: number;
  flash: number;
  beamPair: (key: string, cx: number, cy: number, a: number, L: number, k: number) => void;
  trace: (key: string, x0: number, x1: number, by: number, amp: number, period: number, v: number, held: number) => void;
};

export const pulsarViews = ({ p, w, h, t, s, id, X, Y, out, P, flash, beamPair, trace }: PulsarCtx) => {
  const view = p.view;
  // ---------- collapse: a giant explodes, the core crushes; a city for scale ----------
  if (view === "collapse") {
    const c = p.collapse;
    const cx = X(0.5);
    const cy = Y(0.42);
    const giantK = 1 - smooth(0.25, 0.42, c);
    if (giantK > 0.01) {
      const r = X(0.36) * (1 + 0.03 * Math.sin(t * 3)) * (1 - 0.2 * smooth(0.15, 0.35, c));
      out.push(<circle key="giant" cx={cx} cy={cy} r={f2(r)} fill={`url(#${id}-giant)`} opacity={f2(giantK)} />);
    }
    const boom = smooth(0.28, 0.75, c);
    if (boom > 0.001 && boom < 0.999) {
      const r = X(0.1) + boom * X(0.75);
      out.push(<circle key="shock" cx={cx} cy={cy} r={f2(r)} fill="none" stroke="#ffe7a8" strokeWidth={f2(40 * s * (1 - boom))} opacity={f2(1 - boom)} />);
      out.push(<circle key="shock2" cx={cx} cy={cy} r={f2(r * 0.8)} fill="#ff9a4a" opacity={f2(0.35 * (1 - boom))} />);
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * 2 * Math.PI + rand(p.seed, `fr${i}`) * 0.2;
        const rr = r * (0.75 + rand(p.seed, `fd${i}`) * 0.35);
        out.push(<circle key={`frag${i}`} cx={f2(cx + rr * Math.cos(a))} cy={f2(cy + rr * Math.sin(a))} r={f2((6 + 10 * rand(p.seed, `fs${i}`)) * s)} fill={i % 2 ? "#ffb35c" : "#ff6a9a"} opacity={f2(1 - boom)} />);
      }
    }
    const coreK = smooth(0.3, 0.5, c);
    if (coreK > 0.01) {
      const small = X(0.11) - (X(0.11) - X(0.03)) * smooth(0.45, 1, c);
      const city = ease(p.city);
      const r = small + (X(0.22) - small) * city;
      const ccy = cy + (Y(0.58) - cy) * city;
      out.push(<circle key="nsglow" cx={cx} cy={f2(ccy)} r={f2(r * 2.6)} fill={`url(#${id}-glow)`} opacity={f2(coreK * (0.6 + 0.4 * flash))} />);
      out.push(<circle key="ns" cx={cx} cy={f2(ccy)} r={f2(r)} fill={`url(#${id}-ns)`} opacity={f2(coreK)} />);
      if (city > 0.01) {
        // A skyline in front of the ball, the same width as it: "a ball the size of a city".
        const base = Y(0.86);
        const rise = Y(0.3) * city;
        out.push(<rect key="cgnd" x={0} y={f2(base)} width={w} height={f2(h - base)} fill="#120724" />);
        for (let i = 0; i < 16; i++) {
          const bx = X(0.06 + i * 0.056);
          const bh = rise * (0.35 + 0.65 * rand(p.seed, `bh${i}`));
          out.push(<rect key={`bld${i}`} x={f2(bx)} y={f2(base - bh)} width={f2(X(0.05))} height={f2(bh)} fill="#1d0f35" stroke="#2c1a4d" strokeWidth={f2(2 * s)} />);
          for (let j = 0; j < Math.floor(bh / (28 * s)); j++) {
            if (rand(p.seed, `wn${i}-${j}`) > 0.55) out.push(<rect key={`win${i}-${j}`} x={f2(bx + X(0.014))} y={f2(base - bh + 14 * s + j * 28 * s)} width={f2(X(0.02))} height={f2(10 * s)} fill={YELLOW} opacity={0.85} />);
          }
        }
        // Width marker: the ball spans the skyline.
        out.push(<line key="span" x1={f2(cx - r)} x2={f2(cx + r)} y1={f2(base + Y(0.04))} y2={f2(base + Y(0.04))} stroke={CYAN} strokeWidth={f2(6 * s)} opacity={f2(city)} />);
      } else {
        out.push(<rect key="cgnd0" x={0} y={Y(0.86)} width={w} height={Y(0.14)} fill="#120724" opacity={0.7} />);
      }
    }
  }

  // ---------- spin: the skater pulls in their arms; the ball spins up ----------
  if (view === "spin") {
    const k = ease(p.spin);
    const rate = 0.6 + 2.6 * k; // turns per second
    const th = 2 * Math.PI * rate * t;
    // The rink, filling the foot of the frame.
    out.push(<rect key="rink" x={0} y={Y(0.7)} width={w} height={Y(0.3)} fill="#bfe6ff" />);
    out.push(<ellipse key="rinkline" cx={X(0.3)} cy={Y(0.78)} rx={X(0.22)} ry={Y(0.03)} fill="none" stroke="#7fb8de" strokeWidth={f2(5 * s)} />);
    // Skater (left): a dark silhouette whose width follows cos(theta) to read as turning.
    const sx = X(0.3);
    const foot = Y(0.78);
    const sc = Math.cos(th);
    const armOut = X(0.2) * (1 - 0.8 * k);
    const body = (
      <g key="skater" transform={`translate(${f2(sx)},0) scale(${f2(0.35 + 0.65 * Math.abs(sc))},1) translate(${f2(-sx)},0)`} stroke={INK} strokeWidth={f2(16 * s)} strokeLinecap="round" fill={INK}>
        <circle cx={f2(sx)} cy={f2(foot - Y(0.33))} r={f2(X(0.045))} />
        <line x1={f2(sx)} y1={f2(foot - Y(0.3))} x2={f2(sx)} y2={f2(foot - Y(0.13))} />
        <line x1={f2(sx)} y1={f2(foot - Y(0.13))} x2={f2(sx)} y2={f2(foot)} />
        <line x1={f2(sx)} y1={f2(foot - Y(0.13))} x2={f2(sx + X(0.06))} y2={f2(foot - Y(0.06))} />
        <line x1={f2(sx - armOut)} y1={f2(foot - Y(0.26 - 0.04 * k))} x2={f2(sx + armOut)} y2={f2(foot - Y(0.26 - 0.04 * k))} />
      </g>
    );
    out.push(body);
    // Speed arcs around the skater.
    for (let i = 0; i < 3; i++) {
      const a0 = th + (i * 2 * Math.PI) / 3;
      const r = X(0.2);
      out.push(<path key={`arc${i}`} d={`M${f2(sx + r * Math.cos(a0))},${f2(foot - Y(0.18) + r * 0.35 * Math.sin(a0))} A${f2(r)},${f2(r * 0.35)} 0 0 1 ${f2(sx + r * Math.cos(a0 + 0.9))},${f2(foot - Y(0.18) + r * 0.35 * Math.sin(a0 + 0.9))}`} fill="none" stroke="#ffffff" strokeWidth={f2(6 * s)} opacity={f2(0.3 + 0.6 * k)} strokeLinecap="round" />);
    }
    // The ball (right, upper): longitude stripes running across it.
    const bx = X(0.7);
    const byy = Y(0.36);
    const br = X(0.2);
    out.push(<circle key="ballglow" cx={f2(bx)} cy={f2(byy)} r={f2(br * 1.9)} fill={`url(#${id}-glow)`} opacity={0.5} />);
    out.push(<circle key="ball" cx={f2(bx)} cy={f2(byy)} r={f2(br)} fill={`url(#${id}-ns)`} />);
    out.push(
      <clipPath key="ballclip" id={`${id}-bc`}>
        <circle cx={f2(bx)} cy={f2(byy)} r={f2(br)} />
      </clipPath>,
    );
    const stripes: React.ReactNode[] = [];
    for (let i = 0; i < 6; i++) {
      const lon = th * 0.6 + (i * Math.PI) / 6;
      const xx = Math.sin(lon);
      if (Math.cos(lon) < 0) continue;
      stripes.push(<ellipse key={`lon${i}`} cx={f2(bx)} cy={f2(byy)} rx={f2(Math.abs(xx) * br)} ry={f2(br)} fill="none" stroke="#3f7fbf" strokeWidth={f2(5 * s)} opacity={0.6} />);
    }
    out.push(<g key="stripes" clipPath={`url(#${id}-bc)`}>{stripes}</g>);
  }

  // ---------- beams: the lighthouse ----------
  if (view === "beams") {
    const sx = X(BM.star.x);
    const sy = Y(BM.star.y);
    const a = (2 * Math.PI * t) / P + Math.PI; // a beam points at the Earth (angle 0) at each tick
    beamPair("bb", sx, sy, a + Math.PI, X(1.3), p.beams);
    // Magnetic axis (tilted) and spin axis.
    out.push(<line key="spinax" x1={f2(sx)} y1={f2(sy - X(0.16))} x2={f2(sx)} y2={f2(sy + X(0.16))} stroke="#ffffff" strokeWidth={f2(3 * s)} strokeDasharray={`${f2(10 * s)} ${f2(8 * s)}`} opacity={0.5} />);
    out.push(<circle key="nsg" cx={f2(sx)} cy={f2(sy)} r={f2(X(0.15))} fill={`url(#${id}-glow)`} opacity={f2(0.6 + 0.4 * flash)} />);
    out.push(<circle key="ns" cx={f2(sx)} cy={f2(sy)} r={f2(X(0.055))} fill={`url(#${id}-ns)`} />);
    const ek = ease(p.earth);
    if (ek > 0.01) {
      const ex = X(BM.earth.x);
      const ey = Y(BM.earth.y);
      const er = X(0.07) * ek;
      out.push(<circle key="ehit" cx={f2(ex)} cy={f2(ey)} r={f2(er * 2.4)} fill={`url(#${id}-glow)`} opacity={f2(ek * flash)} />);
      out.push(<circle key="earth" cx={f2(ex)} cy={f2(ey)} r={f2(er)} fill="#2f7fe0" stroke="#ffffff" strokeWidth={f2(3 * s)} />);
      out.push(<path key="land" d={`M${f2(ex - er * 0.5)},${f2(ey - er * 0.4)} q${f2(er * 0.4)},${f2(-er * 0.3)} ${f2(er * 0.7)},${f2(er * 0.1)} q${f2(-er * 0.1)},${f2(er * 0.5)} ${f2(-er * 0.5)},${f2(er * 0.6)} z`} fill="#3fbf5a" />);
      // The blip strip below, in step with the hits.
      const y0 = Y(0.66);
      const y1 = Y(0.84);
      out.push(<rect key="strip" x={X(0.06)} y={f2(y0)} width={X(0.88)} height={f2(y1 - y0)} rx={f2(14 * s)} fill={PAPER} stroke={INK} strokeWidth={f2(5 * s)} opacity={f2(ek)} />);
      if (ek > 0.05) trace("bt", X(0.09), X(0.86), y1 - (y1 - y0) * 0.2, (y1 - y0) * 0.6, P, X(0.25) / P, 0);
    }
    const lk = p.lighthouse;
    if (lk > 0.01) {
      const lx = X(0.14);
      const top = Y(0.62);
      const base = Y(0.97);
      out.push(
        <g key="lh" opacity={f2(lk)}>
          <polygon points={pts([[lx - X(0.035), top], [lx + X(0.035), top], [lx + X(0.065), base], [lx - X(0.065), base]])} fill="#f2f2f2" stroke={INK} strokeWidth={f2(5 * s)} />
          <rect x={f2(lx - X(0.05))} y={f2(top + Y(0.08))} width={f2(X(0.1))} height={f2(Y(0.03))} fill="#d0312d" />
          <rect x={f2(lx - X(0.058))} y={f2(top + Y(0.19))} width={f2(X(0.116))} height={f2(Y(0.03))} fill="#d0312d" />
          <rect x={f2(lx - X(0.04))} y={f2(top - Y(0.04))} width={f2(X(0.08))} height={f2(Y(0.04))} fill={YELLOW} stroke={INK} strokeWidth={f2(4 * s)} />
          <polygon points={pts([[lx - X(0.05), top - Y(0.04)], [lx + X(0.05), top - Y(0.04)], [lx, top - Y(0.075)]])} fill={INK} />
        </g>,
      );
      beamPair("lhb", lx, top - Y(0.02), a + Math.PI, X(0.6), lk * 0.8);
    }
    out.push(<rect key="bgnd" x={0} y={Y(0.88)} width={w} height={Y(0.12)} fill="#120724" opacity={0.9} />);
  }
};
