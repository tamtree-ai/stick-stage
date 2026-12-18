/**
 * Series 012 (Giant's Causeway): shared helpers and the top-down views (`map`, `sheet`, `section`) of
 * the `causeway` figure. Split out of causeway.tsx to keep each file under ~300 lines.
 */
import React from "react";
import { clamp, f2 } from "../../lib/math";
import { rand } from "../../lib/seed";
import type { CausewayP } from "../paramsCauseway";
import { MAP } from "../causewayGeom";
import { mix } from "../playaGeom";

export const ease = (x: number) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
export const smooth = (a: number, b: number, x: number) => {
  const u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};
export type Pt = [number, number];
export const pts = (a: Pt[]) => a.map(([x, y]) => `${f2(x)},${f2(y)}`).join(" ");
export const SQ3 = Math.sqrt(3);

export const SKY = {
  day: ["#7fbfe6", "#d6eef8"],
  dusk: ["#2b1a45", "#f39a4f"],
  grey: ["#8fa6b8", "#dfe7ec"],
} as const;

/** Hexagon cells over a rect (pointy top), with shared jittered vertices so neighbours meet exactly. */
export const hexCells = (seed: string, key: string, x0: number, y0: number, w: number, h: number, r: number, jit: number) => {
  const vx = (x: number, y: number): Pt => {
    const k = `${key}${Math.round(x * 10)}:${Math.round(y * 10)}`;
    return [x + (rand(seed, `${k}x`) - 0.5) * jit * r, y + (rand(seed, `${k}y`) - 0.5) * jit * r];
  };
  const cells: { c: Pt; v: Pt[] }[] = [];
  const dx = SQ3 * r;
  const dy = 1.5 * r;
  for (let j = -1; j * dy < h + 2 * r; j++) {
    for (let i = -1; i * dx < w + 2 * dx; i++) {
      const cx = x0 + i * dx + (j % 2 ? dx / 2 : 0);
      const cy = y0 + j * dy;
      const v: Pt[] = [];
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI / 3) * k + Math.PI / 6;
        v.push(vx(cx + r * Math.cos(a), cy + r * Math.sin(a)));
      }
      cells.push({ c: [cx, cy], v });
    }
  }
  return cells;
};
export const shrink = (c: Pt, v: Pt[], k: number): Pt[] => v.map(([x, y]) => [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k]);

export type CausewayCtx = { p: CausewayP; w: number; h: number; t: number; s: number; id: string; out: React.ReactNode[] };

export const causewayViews = ({ p, w, h, t, s, id, out }: CausewayCtx) => {
  const X = (fx: number) => fx * w;
  const Y = (fy: number) => fy * h;
  const view = p.view;
  // ---------- Map ----------
  if (view === "map") {
    const night = ease(p.rift);
    out.push(<rect key="msea" x={0} y={0} width={w} height={h} fill={mix("#2a78a0", "#0d1b2c", night * 0.8)} />);
    for (let i = 0; i < 10; i++) {
      const ph = (t * 0.12 + i / 10) % 1;
      out.push(<line key={`mw${i}`} x1={X(0.1 + rand(p.seed, `mwx${i}`) * 0.7)} x2={X(0.18 + rand(p.seed, `mwx${i}`) * 0.7)} y1={Y(ph)} y2={Y(ph)} stroke="#ffffff" strokeWidth={f2(3 * s)} opacity={0.18 * (1 - night)} />);
    }
    const blob = (key: string, cx: number, cy: number, rx: number, ry: number, n = 22) => {
      const a: Pt[] = [];
      for (let i = 0; i < n; i++) {
        const th = (i / n) * Math.PI * 2;
        const k = 0.8 + 0.35 * rand(p.seed, `${key}${i}`);
        a.push([X(cx + Math.cos(th) * rx * k), Y(cy + Math.sin(th) * ry * k)]);
      }
      return a;
    };
    const land = mix("#4f8a3c", "#1b2a1a", night * 0.7);
    const edge = mix("#e8dca6", "#3a3a2a", night * 0.7);
    const lands: [string, Pt[]][] = [
      ["ire", blob("ire", 0.3, 0.92, 0.55, 0.3, 30)],
      ["kin", blob("kin", 0.98, 0.5, 0.12, 0.2)],
      ["mul", blob("mul", 0.9, 0.12, 0.25, 0.1)],
      ["isl", blob("isl", 0.4, 0.06, 0.18, 0.06)],
      ["sta", blob("sta", MAP.staffa.x, MAP.staffa.y, 0.025, 0.012, 10)],
    ];
    for (const [k, a] of lands) out.push(<polygon key={`ml${k}`} points={pts(a)} fill={land} stroke={edge} strokeWidth={f2(7 * s)} strokeLinejoin="round" />);
    // Rift: glowing fissures across both lands and the sea floor between.
    if (p.rift > 0.001) {
      for (let i = 0; i < 7; i++) {
        const fx = 0.12 + i * 0.13;
        const fy = 0.78 - i * 0.09;
        const d = `M${X(fx - 0.05)},${Y(fy + 0.04)} L${X(fx)},${Y(fy)} L${X(fx + 0.03)},${Y(fy - 0.05)} L${X(fx + 0.08)},${Y(fy - 0.07)}`;
        const on = smooth(i / 9, i / 9 + 0.3, p.rift);
        out.push(<path key={`rg${i}`} d={d} fill="none" stroke="#ff7a1a" strokeWidth={f2(22 * s)} opacity={0.35 * on} strokeLinecap="round" />);
        out.push(<path key={`rf${i}`} d={d} fill="none" stroke="#ffd27a" strokeWidth={f2(7 * s)} opacity={on * (0.75 + 0.25 * Math.sin(t * 8 + i))} strokeLinecap="round" />);
      }
    }
    // Lava floods out from the rift over both lands.
    if (p.lava > 0.001) {
      for (let i = 0; i < 26; i++) {
        const u = rand(p.seed, `lv${i}`);
        const fx = 0.1 + u * 0.85;
        const fy = 0.82 - u * 0.65 + (rand(p.seed, `lvy${i}`) - 0.5) * 0.15;
        const r = X(0.05 + 0.16 * ease(p.lava)) * (0.6 + 0.6 * rand(p.seed, `lvr${i}`)) * smooth(u * 0.4, u * 0.4 + 0.5, p.lava);
        out.push(<circle key={`lg${i}`} cx={X(fx)} cy={Y(fy)} r={f2(r * 1.25)} fill="#ff5a1a" opacity={0.35} />);
        out.push(<circle key={`lc${i}`} cx={X(fx)} cy={Y(fy)} r={f2(r)} fill={i % 3 ? "#ff8a1f" : "#ffb347"} />);
      }
      for (let i = 0; i < 18; i++) {
        const ph = (t * 0.7 + rand(p.seed, `bb${i}`)) % 1;
        const fx = 0.15 + rand(p.seed, `bbx${i}`) * 0.75;
        const fy = 0.8 - rand(p.seed, `bbx${i}`) * 0.6;
        out.push(<circle key={`bb${i}`} cx={X(fx)} cy={Y(fy)} r={f2(X(0.008) * (0.5 + ph) * ease(p.lava))} fill="#ffe08a" opacity={1 - ph} />);
      }
    }
    // The crossing and the pins.
    if (p.route > 0.001) {
      const a = MAP.causeway;
      const b = MAP.staffa;
      const d = `M${X(a.x)},${Y(a.y)} Q${X(0.4)},${Y(0.35)} ${X(b.x)},${Y(b.y)}`;
      out.push(<path key="route" d={d} fill="none" stroke="#ffffff" strokeWidth={f2(9 * s)} strokeDasharray={`${f2(22 * s)} ${f2(16 * s)}`} pathLength={1000} strokeDashoffset={0} opacity={0.95} style={{ clipPath: undefined }} mask={`url(#${id}-rm)`} />);
      out.push(
        <defs key="rmask">
          <mask id={`${id}-rm`}>
            <path d={d} fill="none" stroke="#ffffff" strokeWidth={f2(30 * s)} pathLength={1} strokeDasharray={`${f2(p.route)} 1`} />
          </mask>
        </defs>,
      );
    }
    const pin = (key: string, x: number, y: number, k: number, col: string) => {
      if (k <= 0.001) return null;
      const r = X(0.035) * ease(k);
      return (
        <g key={key}>
          <ellipse cx={X(x)} cy={Y(y)} rx={r * 0.8} ry={r * 0.3} fill="#000000" opacity={0.3} />
          <path d={`M${X(x)},${Y(y)} L${X(x) - r * 0.8},${Y(y) - r * 1.6} A${r},${r} 0 1 1 ${X(x) + r * 0.8},${Y(y) - r * 1.6} Z`} fill={col} stroke="#16161a" strokeWidth={f2(4 * s)} />
          <circle cx={X(x)} cy={Y(y) - r * 2.1} r={r * 0.4} fill="#ffffff" />
        </g>
      );
    };
    out.push(pin("pa", MAP.causeway.x, MAP.causeway.y, p.pins, "#e63946"));
    out.push(pin("pb", MAP.staffa.x, MAP.staffa.y, clamp(p.pins * 2 - 1, 0, 1), "#ffd166"));
  }

  // ---------- Sheet: a lava sheet cracking into hexagons (top view), with the mud panel ----------
  if (view === "sheet") {
    const cool = ease(p.cool);
    out.push(<rect key="shbg" x={0} y={0} width={w} height={h} fill="#141416" />);
    const seeds: Pt[] = [[0.3, 0.25], [0.7, 0.45], [0.35, 0.62]];
    const thr = (fx: number, fy: number, k: string, sc: number) => {
      const d = Math.min(...seeds.map(([a, b]) => Math.hypot(fx - a, (fy - b) * sc)));
      return d / 0.55 + rand(p.seed, k) * 0.12;
    };
    const cells = hexCells(p.seed, "lv", X(-0.05), Y(-0.03), w * 1.1, h, X(0.085), 0.35);
    cells.forEach((c, i) => {
      const g = clamp((p.crack * 1.3 - thr(c.c[0] / w, c.c[1] / h, `lc${i}`, 1)) / 0.18, 0, 1);
      const hot = mix("#ff7a1a", "#ffb347", 0.35 + g * (rand(p.seed, `lh${i}`) - 0.5) * 0.6);
      const col = mix(hot, mix("#45484d", mix("#3c3f44", "#5c5f64", rand(p.seed, `lg${i}`)), g), cool);
      out.push(<polygon key={`lv${i}`} points={pts(shrink(c.c, c.v, 1 - 0.12 * g))} fill={col} />);
    });
    // Hot glow while it's molten.
    for (let i = 0; i < 8 && cool < 0.98; i++) {
      const fx = rand(p.seed, `gx${i}`);
      const fy = rand(p.seed, `gy${i}`) * 0.7;
      out.push(<circle key={`gl${i}`} cx={X(fx + Math.sin(t * 0.6 + i) * 0.02)} cy={Y(fy)} r={X(0.12)} fill="#ffe08a" opacity={0.18 * (1 - cool)} />);
    }
    if (p.mud > 0.001) {
      const top = h - Y(0.4) * ease(p.mud);
      out.push(<rect key="mudbg" x={0} y={top} width={w} height={h - top} fill="#3b2614" />);
      const mc = hexCells(p.seed, "md", X(-0.05), top, w * 1.1, h - top + X(0.06), X(0.05), 0.55);
      mc.forEach((c, i) => {
        if (c.c[1] < top - X(0.02)) return;
        const g = clamp((p.crack * 1.3 - thr(c.c[0] / w, 0.3 + (c.c[1] - top) / h, `mc${i}`, 1.6)) / 0.18, 0, 1);
        const v = shrink(c.c, c.v, 1 - 0.18 * g).map(([x, y]) => [x, Math.max(top, y)] as Pt);
        out.push(<polygon key={`md${i}`} points={pts(v)} fill={mix("#8a6440", "#a98256", rand(p.seed, `mg${i}`))} />);
      });
      out.push(<line key="mudline" x1={0} x2={w} y1={top} y2={top} stroke="#ffffff" strokeWidth={f2(10 * s)} />);
    }
  }

  // ---------- Section: cracks creeping down through the cooling flow ----------
  if (view === "section") {
    const top = 0.3;
    const bot = 0.74;
    const sec = clamp(p.section, 0, 1);
    out.push(
      <defs key="sdefs">
        <linearGradient id={`${id}-hot`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff9a2a" />
          <stop offset="1" stopColor="#d8401a" />
        </linearGradient>
      </defs>,
      <rect key="ssky" x={0} y={0} width={w} height={Y(top)} fill={SKY.day[0]} />,
      <rect key="ssky2" x={0} y={Y(top * 0.5)} width={w} height={Y(top * 0.5)} fill={SKY.day[1]} opacity={0.6} />,
      <rect key="shot" x={0} y={Y(top)} width={w} height={Y(bot - top)} fill={`url(#${id}-hot)`} />,
    );
    const front = top + (bot - top) * 0.82 * ease(sec);
    const frontB = bot - (bot - top) * 0.16 * ease(sec);
    out.push(<rect key="scool" x={0} y={Y(top)} width={w} height={Y(front - top)} fill="#3e4146" />);
    out.push(<rect key="scoolb" x={0} y={Y(frontB)} width={w} height={Y(bot - frontB)} fill="#3e4146" />);
    out.push(<line key="sfront" x1={0} x2={w} y1={Y(front)} y2={Y(front)} stroke="#ffd27a" strokeWidth={f2(8 * s)} opacity={0.8} />);
    // Bedrock below.
    out.push(<rect key="sbed" x={0} y={Y(bot)} width={w} height={h - Y(bot)} fill="#2b2420" />);
    for (let i = 0; i < 4; i++) out.push(<line key={`sbl${i}`} x1={0} x2={w} y1={Y(bot + 0.05 + i * 0.06)} y2={Y(bot + 0.06 + i * 0.06)} stroke="#3d342e" strokeWidth={f2(5 * s)} />);
    // Cracks: from the top down to the front, from the base up.
    const n = 9;
    for (let i = 0; i < n; i++) {
      const fx = (i + 0.5) / n + (rand(p.seed, `cx${i}`) - 0.5) * 0.03;
      const segs: Pt[] = [];
      for (let y = top; y <= front; y += 0.02) segs.push([X(fx + Math.sin(y * 40 + i) * 0.004), Y(y)]);
      if (segs.length > 1) out.push(<polyline key={`sct${i}`} points={pts(segs)} fill="none" stroke="#121212" strokeWidth={f2(9 * s)} strokeLinecap="round" />);
      const up: Pt[] = [];
      for (let y = bot; y >= frontB; y -= 0.02) up.push([X(fx + Math.sin(y * 40 + i) * 0.004), Y(y)]);
      if (up.length > 1) out.push(<polyline key={`scb${i}`} points={pts(up)} fill="none" stroke="#121212" strokeWidth={f2(9 * s)} strokeLinecap="round" />);
    }
    // Heat shimmer over the top while it's hot.
    for (let i = 0; i < 6 && sec < 0.9; i++) {
      const ph = (t * 0.8 + i / 6) % 1;
      const fx = 0.1 + i * 0.15;
      out.push(<path key={`shm${i}`} d={`M${X(fx)},${Y(top - 0.01 - ph * 0.12)} q${X(0.02)},${-Y(0.015)} 0,${-Y(0.03)} q${-X(0.02)},${-Y(0.015)} 0,${-Y(0.03)}`} fill="none" stroke="#ffffff" strokeWidth={f2(4 * s)} opacity={0.5 * (1 - ph) * (1 - sec)} />);
    }
    // Surface: the column tops, slightly bumpy.
    out.push(<rect key="ssurf" x={0} y={Y(top) - 4 * s} width={w} height={8 * s} fill="#222326" />);
  }
};
