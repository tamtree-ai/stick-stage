/**
 * Series 013 (the first pulsar, "Little Green Men"): `pulsar`. One figure, six pictures (`view`), each filling
 * the box top to bottom (playbook rule 9b):
 * - `array`: night over a radio-antenna field. A magenta/indigo nebula sky; the ticking star at the top with cyan
 *   pulse rings (one every `period` s, the first at t = 0) and two sweeping beams; a chart strip whose pen jumps on
 *   each tick; orange antenna posts and wires at the foot. With `poster` it carries the frame-0 tags (`gap` bracket
 *   between two peaks, `nick` beside the little green man, `stamp` date line, "?" by the star), held still.
 * - `chart`: the recorder paper close up; the green trace spikes on each tick, the pen jumps; `doodle` grows the
 *   little green man.
 * - `sky`: a star map; the first source ticks, `second` adds another ticking at its own rate elsewhere; `ask`.
 * - `collapse`: a red giant explodes and its core crushes to a tiny ball; `city` brings a skyline for scale.
 * - `spin`: a skater silhouette pulls in their arms and spins up beside the spinning ball (`spin`).
 * - `beams`: the spinning star sweeps two beams like a lighthouse (`lighthouse`); `earth` blinks as a beam
 *   crosses it, and a blip lands on the strip below.
 * A pure function of its params (tween them), the seed and `t`. The pulse is a ring and a glow, never a full
 * white frame (photosensitivity), at under 1 Hz.
 */
import React from "react";
import { clamp, f2 } from "../../lib/math";
import { rand } from "../../lib/seed";
import { posterFont } from "../../text/fonts";
import type { PulsarP } from "../paramsPulsar";
import { BM, PS, SKYSRC } from "../pulsarGeom";
import { type DrawProps } from "./common";

const ease = (x: number) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
const smooth = (a: number, b: number, x: number) => {
  const u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};
type Pt = [number, number];
const pts = (a: Pt[]) => a.map(([x, y]) => `${f2(x)},${f2(y)}`).join(" ");

const CYAN = "#5ef2ff";
const GREEN = "#2fd35a";
const GREEN_HI = "#7dff6a";
const YELLOW = "#ffd166";
const ORANGE = "#ff8a2a";
const PAPER = "#f6efd9";
const INK = "#16161a";

/** Phase 0…1 of the tick (0 = the pulse), and its flash 1 → 0. */
const tick = (t: number, period: number) => {
  const ph = (((t % period) + period) % period) / period;
  return { ph, flash: Math.exp(-ph * 7) };
};

export const Pulsar: React.FC<DrawProps<PulsarP>> = ({ p, w, h, t, fontFamily }) => {
  const id = `ps-${p.seed}`;
  const X = (fx: number) => fx * w;
  const Y = (fy: number) => fy * h;
  const s = w / 1080;
  const font = posterFont(fontFamily ?? "sans-serif");
  const out: React.ReactNode[] = [];
  const view = p.view;
  const P = p.period;
  const { flash } = tick(t, P);

  /** A poster tag: bold condensed text on a dark plate, centred on (fx, fy). */
  const tagText = (key: string, fx: number, fy: number, text: string, color: string, size: number, opacity: number) => {
    if (!text || opacity <= 0.01) return;
    const fs = size * s;
    const half = (text.length * fs * 0.42) / 2 + 18 * s;
    out.push(
      <g key={key} opacity={f2(opacity)}>
        <rect x={f2(X(fx) - half)} y={f2(Y(fy) - fs * 0.62)} width={f2(half * 2)} height={f2(fs * 1.2)} rx={f2(10 * s)} fill={INK} opacity={0.82} />
        <text x={f2(X(fx))} y={f2(Y(fy) + fs * 0.02)} fontSize={f2(fs)} fontFamily={font} fontWeight={900} textAnchor="middle" dominantBaseline="middle" fill={color} style={{ letterSpacing: "0.02em" }}>
          {text}
        </text>
      </g>,
    );
  };

  /** A ticking source: glow, core and expanding rings (the newest at the last tick). */
  const source = (key: string, cx: number, cy: number, r: number, period: number, color: string, k = 1) => {
    const tk = tick(t, period);
    for (let n = 0; n < 3; n++) {
      const age = (tk.ph + n) / 3;
      out.push(<circle key={`${key}ring${n}`} cx={f2(cx)} cy={f2(cy)} r={f2(r * 1.4 + age * X(0.42))} fill="none" stroke={color} strokeWidth={f2((10 - age * 7) * s)} opacity={f2(k * 0.85 * (1 - age))} />);
    }
    out.push(<circle key={`${key}glow`} cx={f2(cx)} cy={f2(cy)} r={f2(r * (2.6 + 2.2 * tk.flash))} fill={`url(#${id}-glow)`} opacity={f2(k * (0.55 + 0.45 * tk.flash))} />);
    out.push(<circle key={`${key}core`} cx={f2(cx)} cy={f2(cy)} r={f2(r * (1 + 0.25 * tk.flash))} fill="#ffffff" opacity={f2(k)} />);
  };

  /** Two opposite beams from (cx, cy) at angle a (radians), length L. */
  const beamPair = (key: string, cx: number, cy: number, a: number, L: number, k: number) => {
    if (k <= 0.01) return;
    for (const [n, off] of [[0, 0], [1, Math.PI]] as const) {
      const b = a + off;
      for (const [m, half, op] of [[0, 0.16, 0.16], [1, 0.07, 0.32]] as const) {
        const tip1: Pt = [cx + L * Math.cos(b - half), cy + L * Math.sin(b - half)];
        const tip2: Pt = [cx + L * Math.cos(b + half), cy + L * Math.sin(b + half)];
        out.push(<polygon key={`${key}b${n}${m}`} points={pts([[cx, cy], tip1, tip2])} fill={CYAN} opacity={f2(op * k)} />);
      }
    }
  };

  /** A trace across [x0, x1] at baseline by (px), peak height ph (px). The pen sits at x1; paper speed v (px/s). */
  const trace = (key: string, x0: number, x1: number, by: number, amp: number, period: number, v: number, held: number) => {
    const te = Math.max(0, t - held);
    const pts2: Pt[] = [];
    const n = Math.max(40, Math.round((x1 - x0) / (3 * s)));
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const tau = te - (x1 - x) / v;
      const ph = (((tau % period) + period) % period);
      const spike = ph < 0.05 ? Math.sin((ph / 0.05) * Math.PI) : 0;
      const noise = (rand(p.seed, `${key}${Math.floor(tau * 40)}`) - 0.5) * 0.1;
      pts2.push([x, by - amp * (spike + noise)]);
    }
    out.push(<polyline key={`${key}tr`} points={pts(pts2)} fill="none" stroke={GREEN} strokeWidth={f2(6 * s)} strokeLinejoin="round" />);
    // The pen arm: it jumps on every real tick (even while the paper is held).
    const jump = tick(t, period).flash;
    const penY = by - amp * jump * 0.95;
    out.push(<line key={`${key}arm`} x1={f2(x1)} y1={f2(penY)} x2={f2(x1 + X(0.08))} y2={f2(by - amp * 0.3)} stroke={INK} strokeWidth={f2(8 * s)} strokeLinecap="round" />);
    out.push(<circle key={`${key}pen`} cx={f2(x1)} cy={f2(penY)} r={f2(9 * s)} fill={GREEN_HI} stroke={INK} strokeWidth={f2(3 * s)} />);
  };

  /** The little green man: a doodle at (cx, cy), height hh (px); wave 0…1 swings his arm. */
  const greenMan = (key: string, cx: number, cy: number, hh: number, wave: number) => {
    const r = hh * 0.22;
    const sw = (3 + hh * 0.03) * s;
    const arm = -0.6 - 0.6 * Math.sin(t * 7) * wave;
    out.push(
      <g key={key} stroke={INK} strokeWidth={f2(sw)} strokeLinecap="round" fill={GREEN_HI}>
        <ellipse cx={f2(cx)} cy={f2(cy - hh * 0.55)} rx={f2(r)} ry={f2(r * 1.15)} />
        <line x1={f2(cx - r * 0.4)} y1={f2(cy - hh * 0.75)} x2={f2(cx - r * 0.8)} y2={f2(cy - hh * 0.98)} />
        <line x1={f2(cx + r * 0.4)} y1={f2(cy - hh * 0.75)} x2={f2(cx + r * 0.8)} y2={f2(cy - hh * 0.98)} />
        <circle cx={f2(cx - r * 0.8)} cy={f2(cy - hh * 0.98)} r={f2(r * 0.14)} />
        <circle cx={f2(cx + r * 0.8)} cy={f2(cy - hh * 0.98)} r={f2(r * 0.14)} />
        <ellipse cx={f2(cx - r * 0.38)} cy={f2(cy - hh * 0.58)} rx={f2(r * 0.22)} ry={f2(r * 0.3)} fill="#ffffff" />
        <ellipse cx={f2(cx + r * 0.38)} cy={f2(cy - hh * 0.58)} rx={f2(r * 0.22)} ry={f2(r * 0.3)} fill="#ffffff" />
        <line x1={f2(cx)} y1={f2(cy - hh * 0.32)} x2={f2(cx)} y2={f2(cy - hh * 0.05)} />
        <line x1={f2(cx)} y1={f2(cy - hh * 0.25)} x2={f2(cx - r * 1.2)} y2={f2(cy - hh * 0.12)} />
        <line x1={f2(cx)} y1={f2(cy - hh * 0.25)} x2={f2(cx + r * 1.2 * Math.cos(arm))} y2={f2(cy - hh * 0.25 + r * 1.2 * Math.sin(arm))} />
        <line x1={f2(cx)} y1={f2(cy - hh * 0.05)} x2={f2(cx - r * 0.7)} y2={f2(cy + hh * 0.1)} />
        <line x1={f2(cx)} y1={f2(cy - hh * 0.05)} x2={f2(cx + r * 0.7)} y2={f2(cy + hh * 0.1)} />
      </g>,
    );
  };

  // ---------- Shared defs ----------
  out.push(
    <defs key="defs">
      <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0b0624" />
        <stop offset="0.45" stopColor="#2a0f55" />
        <stop offset="1" stopColor="#6a1a6e" />
      </linearGradient>
      <radialGradient id={`${id}-glow`}>
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.9" />
        <stop offset="0.25" stopColor={CYAN} stopOpacity="0.6" />
        <stop offset="1" stopColor={CYAN} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-neb1`}>
        <stop offset="0" stopColor="#ff4fb3" stopOpacity="0.55" />
        <stop offset="1" stopColor="#ff4fb3" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-neb2`}>
        <stop offset="0" stopColor="#3fa9ff" stopOpacity="0.45" />
        <stop offset="1" stopColor="#3fa9ff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-giant`}>
        <stop offset="0" stopColor="#ffd27a" />
        <stop offset="0.55" stopColor="#ff6a2a" />
        <stop offset="1" stopColor="#b3261e" />
      </radialGradient>
      <radialGradient id={`${id}-ns`} cx="0.38" cy="0.35">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="1" stopColor="#8fdcff" />
      </radialGradient>
    </defs>,
  );

  // ---------- Night sky (every view but chart) ----------
  if (view !== "chart") {
    out.push(<rect key="sky" x={0} y={0} width={w} height={h} fill={`url(#${id}-sky)`} />);
    const drift = t * 0.004;
    out.push(<ellipse key="neb1" cx={f2(X(0.22 + drift))} cy={Y(0.2)} rx={X(0.55)} ry={Y(0.16)} fill={`url(#${id}-neb1)`} />);
    out.push(<ellipse key="neb2" cx={f2(X(0.8 - drift))} cy={Y(0.42)} rx={X(0.5)} ry={Y(0.14)} fill={`url(#${id}-neb2)`} />);
    out.push(<ellipse key="neb3" cx={X(0.5)} cy={Y(0.08)} rx={X(0.6)} ry={Y(0.08)} fill={`url(#${id}-neb1)`} opacity={0.6} />);
    for (let i = 0; i < 140; i++) {
      const fx = rand(p.seed, `sx${i}`);
      const fy = rand(p.seed, `sy${i}`) * 0.95;
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * (1 + rand(p.seed, `sr${i}`) * 2.5) + i));
      const r = (1.5 + rand(p.seed, `sz${i}`) * 3.5) * s;
      out.push(<circle key={`st${i}`} cx={f2(X(fx))} cy={f2(Y(fy))} r={f2(r)} fill="#ffffff" opacity={f2(tw)} />);
    }
  }

  // ---------- array: the frame-0 poster and the loop ----------
  if (view === "array") {
    const sx = X(PS.star.x);
    const sy = Y(PS.star.y);
    beamPair("ab", sx, sy, (2 * Math.PI * t) / P - Math.PI / 2, X(0.9), p.beams);
    source("a", sx, sy, X(0.03), P, CYAN);
    // Antenna field: dark ground, rows of orange posts in perspective, wires between them.
    out.push(<rect key="gnd" x={0} y={Y(PS.field)} width={w} height={h - Y(PS.field)} fill="#1c0d2c" />);
    out.push(<rect key="gndglow" x={0} y={Y(PS.field)} width={w} height={Y(0.02)} fill="#ff4fb3" opacity={0.25} />);
    for (let row = 0; row < 6; row++) {
      const z = row / 5; // 0 far … 1 near
      const yTop = Y(PS.field + 0.005 + z * z * 0.2);
      const hp = Y(0.03 + z * 0.13);
      const n = 9 - row;
      const posts: Pt[] = [];
      for (let i = 0; i <= n; i++) {
        const fx = (i + (row % 2 ? 0.5 : 0)) / n;
        posts.push([X(-0.05 + fx * 1.1), yTop]);
      }
      // Wires (two per row), sagging a little; they glow on each tick.
      for (const k of [0.15, 0.55]) {
        const path = posts.map(([x, y], i) => `${i ? "L" : "M"}${f2(x)},${f2(y + k * hp)}`).join(" ");
        out.push(<path key={`wire${row}${k}`} d={path} fill="none" stroke={mix2(row)} strokeWidth={f2((1.5 + z * 3) * s)} opacity={f2(0.55 + 0.45 * flash * z)} />);
      }
      for (const [i, [x, y]] of posts.entries()) {
        out.push(<rect key={`post${row}-${i}`} x={f2(x - (2 + z * 6) * s)} y={f2(y)} width={f2((4 + z * 12) * s)} height={f2(hp)} fill={ORANGE} />);
        // The dipole crossbar on top, so each post reads as an antenna.
        out.push(<rect key={`bar${row}-${i}`} x={f2(x - (12 + z * 34) * s)} y={f2(y - (2 + z * 4) * s)} width={f2((24 + z * 68) * s)} height={f2((3 + z * 7) * s)} fill="#ffb35c" />);
      }
    }
    // The chart strip.
    const cy0 = Y(PS.chart.y0);
    const cy1 = Y(PS.chart.y1);
    out.push(<rect key="chartsh" x={X(0.045)} y={f2(cy0 + 10 * s)} width={X(0.91)} height={f2(cy1 - cy0)} rx={f2(14 * s)} fill="#000000" opacity={0.35} />);
    out.push(<rect key="chart" x={X(0.04)} y={f2(cy0)} width={X(0.92)} height={f2(cy1 - cy0)} rx={f2(14 * s)} fill={PAPER} stroke={INK} strokeWidth={f2(5 * s)} />);
    for (let i = 1; i < 12; i++) out.push(<line key={`cg${i}`} x1={f2(X(0.04 + (0.92 * i) / 12))} x2={f2(X(0.04 + (0.92 * i) / 12))} y1={f2(cy0)} y2={f2(cy1)} stroke="#d9cfb0" strokeWidth={f2(2 * s)} />);
    const x0 = X(0.27);
    const x1 = X(0.86);
    const v = X(0.235) / P; // px per second: one period = 0.235 of the width
    const by = cy1 - (cy1 - cy0) * 0.22;
    const amp = (cy1 - cy0) * 0.62;
    trace("at", x0, x1, by, amp, P, v, p.hold);
    greenMan("gm", X(0.15), cy1 - (cy1 - cy0) * 0.12, (cy1 - cy0) * 0.8, 1 - p.poster * 0.6);
    // Poster tags (held still): the bracket between the two peaks left of the pen, the nickname, the stamp, the "?".
    const k = p.poster;
    if (k > 0.01) {
      const pa = x1 - 2 * P * v;
      const pb = x1 - P * v;
      const yb = cy0 + 14 * s;
      out.push(
        <g key="brk" opacity={f2(k)} stroke={YELLOW} strokeWidth={f2(7 * s)} strokeLinecap="round" fill="none">
          <line x1={f2(pa)} y1={f2(yb)} x2={f2(pb)} y2={f2(yb)} />
          <line x1={f2(pa)} y1={f2(yb)} x2={f2(pa)} y2={f2(by - amp * 0.9)} />
          <line x1={f2(pb)} y1={f2(yb)} x2={f2(pb)} y2={f2(by - amp * 0.9)} />
        </g>,
      );
      tagText("gap", ((pa + pb) / 2) / w, (PS.chart.y0 + PS.chart.y1) / 2 + 0.006, p.gap, YELLOW, 78, k);
      tagText("nick", 0.46, PS.nickY, p.nick, GREEN_HI, 62, k);
      tagText("stamp", 0.46, PS.stampY, p.stamp, YELLOW, 62, k);
      tagText("q", (sx + X(0.13)) / w, PS.star.y - 0.005, "?", CYAN, 96, k);
    }
  }

  // ---------- chart: the recorder paper close up, over the machine ----------
  if (view === "chart") {
    out.push(<rect key="desk" x={0} y={0} width={w} height={h} fill="#3a2350" />);
    const py0 = Y(0.1);
    const py1 = Y(0.5);
    out.push(<rect key="paper" x={X(0.04)} y={f2(py0)} width={X(0.92)} height={f2(py1 - py0)} rx={f2(16 * s)} fill={PAPER} stroke={INK} strokeWidth={f2(6 * s)} />);
    const v = X(0.3) / P;
    const off = (Math.max(0, t - p.hold) * v) % X(0.0766);
    for (let i = 0; i < 14; i++) {
      const gx = X(0.04) + X(0.0766) * i - off;
      if (gx > X(0.04) && gx < X(0.96)) out.push(<line key={`vg${i}`} x1={f2(gx)} x2={f2(gx)} y1={f2(py0)} y2={f2(py1)} stroke="#d9cfb0" strokeWidth={f2(2.5 * s)} />);
    }
    for (let i = 1; i < 8; i++) out.push(<line key={`hg${i}`} x1={X(0.04)} x2={X(0.96)} y1={f2(py0 + ((py1 - py0) * i) / 8)} y2={f2(py0 + ((py1 - py0) * i) / 8)} stroke="#e6ddc3" strokeWidth={f2(2 * s)} />);
    trace("c1", X(0.06), X(0.84), Y(0.4), Y(0.2), P, v, p.hold);
    // The recorder machine under the paper: dark, so the captions read on it (rule 14).
    const my0 = Y(0.52);
    out.push(<rect key="mach" x={X(0.02)} y={f2(my0)} width={X(0.96)} height={f2(h - my0 + 20 * s)} rx={f2(22 * s)} fill="#24222c" stroke={INK} strokeWidth={f2(6 * s)} />);
    out.push(<rect key="slot" x={X(0.06)} y={f2(my0 + Y(0.012))} width={X(0.88)} height={f2(Y(0.012))} rx={f2(6 * s)} fill="#0e0d12" />);
    // Three dials whose needles kick on every tick, and a lamp that flashes.
    for (let i = 0; i < 3; i++) {
      const cx = X(0.2 + i * 0.3);
      const cy = Y(0.86);
      const r = X(0.1);
      const kick = flash * (0.6 + 0.2 * i);
      const ang = Math.PI * (1.15 + 0.7 * kick + 0.05 * Math.sin(t * 9 + i));
      out.push(<circle key={`dial${i}`} cx={f2(cx)} cy={f2(cy)} r={f2(r)} fill="#f6efd9" stroke="#8a8794" strokeWidth={f2(8 * s)} />);
      for (let k = 0; k <= 6; k++) {
        const ta = Math.PI * (1.1 + (0.8 * k) / 6);
        out.push(<line key={`tk${i}-${k}`} x1={f2(cx + r * 0.78 * Math.cos(ta))} y1={f2(cy + r * 0.78 * Math.sin(ta))} x2={f2(cx + r * 0.92 * Math.cos(ta))} y2={f2(cy + r * 0.92 * Math.sin(ta))} stroke={INK} strokeWidth={f2(4 * s)} />);
      }
      out.push(<line key={`nd${i}`} x1={f2(cx)} y1={f2(cy)} x2={f2(cx + r * 0.8 * Math.cos(ang))} y2={f2(cy + r * 0.8 * Math.sin(ang))} stroke="#d0312d" strokeWidth={f2(7 * s)} strokeLinecap="round" />);
      out.push(<circle key={`hub${i}`} cx={f2(cx)} cy={f2(cy)} r={f2(10 * s)} fill={INK} />);
    }
    out.push(<circle key="lampglow" cx={X(0.88)} cy={Y(0.72)} r={f2(X(0.07))} fill={GREEN_HI} opacity={f2(0.5 * flash)} />);
    out.push(<circle key="lamp" cx={X(0.88)} cy={Y(0.72)} r={f2(X(0.03))} fill={flash > 0.3 ? GREEN_HI : "#2d5a33"} stroke={INK} strokeWidth={f2(4 * s)} />);
    // The sticky note with the little green man, stuck on the machine; it grows and the man waves.
    const d = ease(p.doodle);
    if (d > 0.01) {
      const nw = X(0.24 + 0.2 * d);
      const nx = X(0.42) - nw / 2;
      const ny = Y(0.66);
      out.push(<rect key="note" x={f2(nx)} y={f2(ny)} width={f2(nw)} height={f2(nw * 0.95)} fill="#fff27a" stroke={INK} strokeWidth={f2(4 * s)} transform={`rotate(-4 ${f2(nx + nw / 2)} ${f2(ny + nw / 2)})`} />);
      greenMan("gm2", X(0.42), ny + nw * 0.85, nw * 0.75, d);
    }
  }

  // ---------- sky: the first source and a second one elsewhere ----------
  if (view === "sky") {
    // Faint constellation lines.
    const cons: Pt[] = [[0.12, 0.16], [0.24, 0.22], [0.34, 0.3], [0.46, 0.26], [0.58, 0.36], [0.7, 0.56], [0.82, 0.62], [0.74, 0.74]];
    out.push(<polyline key="cons" points={pts(cons.map(([x, y]) => [X(x), Y(y)] as Pt))} fill="none" stroke="#b9a7ff" strokeWidth={f2(2.5 * s)} opacity={0.35} strokeDasharray={`${f2(10 * s)} ${f2(10 * s)}`} />);
    source("s1", X(SKYSRC.a.x), Y(SKYSRC.a.y), X(0.026), P, CYAN);
    const k2 = ease(p.second);
    if (k2 > 0.01) source("s2", X(SKYSRC.b.x), Y(SKYSRC.b.y), X(0.026) * k2, P * 0.89, "#ff7ad9", k2);
    // A grid over the lower frame, like a sky chart, so the frame is full.
    for (let i = 0; i < 8; i++) out.push(<line key={`skg${i}`} x1={0} x2={w} y1={f2(Y(0.7 + i * 0.04))} y2={f2(Y(0.7 + i * 0.04))} stroke="#b9a7ff" strokeWidth={f2(1.5 * s)} opacity={0.18} />);
    for (let i = 0; i < 9; i++) out.push(<line key={`skv${i}`} x1={f2(X(i / 8))} x2={f2(X(0.5 + (i / 8 - 0.5) * 1.6))} y1={Y(0.68)} y2={h} stroke="#b9a7ff" strokeWidth={f2(1.5 * s)} opacity={0.18} />);
    out.push(<rect key="hz" x={0} y={Y(0.86)} width={w} height={Y(0.14)} fill="#120724" opacity={0.85} />);
  }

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

  return <g>{out}</g>;
};

/** Wire colour by row (far rows paler). */
const mix2 = (row: number) => ["#8a5aa8", "#9b62b0", "#b06ab8", "#c573c0", "#d87cc4", "#ea86c8"][row] ?? "#ea86c8";
