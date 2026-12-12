/**
 * Series 012 (Giant's Causeway): `causeway`. One figure, six pictures (`view`), each filling the box
 * from top to bottom (playbook rule 9b: no empty band):
 * - `shore`: low over black hexagon columns stepping down into the sea; a big wave breaks on them on a
 *   2.6 s cycle, already cresting at frame 0 and crashing at ~0.2 s (rule 6b: motion you can see).
 * - `legend`: the same shore at sunset; a giant silhouette rises from the sea and the road of columns
 *   runs out to the horizon (`giant`, `lay`).
 * - `staffa`: the Scottish island: a cliff of standing columns with a sea cave, waves breaking into it.
 * - `map`: top-down; Northern Ireland, the sea, the Scottish isles; `pins`, `route`, `rift`, `lava`, `ask`.
 * - `sheet`: top-down on a lava sheet; `cool` (orange to grey), `crack` (cells open into hexagons
 *   spreading from three nucleation points), `mud` (a drying-mud panel slides up and cracks in step).
 * - `section`: a cross-section of the flow; `section` (cracks creep down from the top, up from the base),
 *   with the cooled rock behind the crack front.
 * A pure function of its params (tween them), the seed and `t`.
 */
import React from "react";
import { clamp, f2 } from "../../lib/math";
import { rand } from "../../lib/seed";
import type { CausewayP } from "../paramsCauseway";
import { CW, MAP, proj } from "../causewayGeom";
import { mix } from "../playaGeom";
import { type DrawProps } from "./common";

const ease = (x: number) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
const smooth = (a: number, b: number, x: number) => {
  const u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};
type Pt = [number, number];
const pts = (a: Pt[]) => a.map(([x, y]) => `${f2(x)},${f2(y)}`).join(" ");
const SQ3 = Math.sqrt(3);

const SKY = {
  day: ["#7fbfe6", "#d6eef8"],
  dusk: ["#2b1a45", "#f39a4f"],
  grey: ["#8fa6b8", "#dfe7ec"],
} as const;

/** Hexagon cells over a rect (pointy top), with shared jittered vertices so neighbours meet exactly. */
const hexCells = (seed: string, key: string, x0: number, y0: number, w: number, h: number, r: number, jit: number) => {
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
const shrink = (c: Pt, v: Pt[], k: number): Pt[] => v.map(([x, y]) => [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k]);

export const Causeway: React.FC<DrawProps<CausewayP>> = ({ p, w, h, t, unit }) => {
  const s = unit * 3;
  const id = `cw-${p.seed}`;
  const X = (fx: number) => fx * w;
  const Y = (fy: number) => fy * h;
  const out: React.ReactNode[] = [];
  const view = p.view;

  // ---------- Sky and sea (shore / legend / staffa) ----------
  const seaView = view === "shore" || view === "legend" || view === "staffa";
  if (seaView) {
    const sky = view === "legend" ? SKY.dusk : view === "staffa" ? SKY.grey : SKY.day;
    out.push(
      <defs key="defs">
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} />
          <stop offset="1" stopColor={sky[1]} />
        </linearGradient>
        <linearGradient id={`${id}-sea`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={view === "legend" ? "#7a4a5a" : view === "staffa" ? "#5f8496" : "#4d9cc0"} />
          <stop offset="1" stopColor={view === "legend" ? "#1d1830" : "#174a66"} />
        </linearGradient>
      </defs>,
      <rect key="sky" x={0} y={0} width={w} height={Y(CW.horizon) + 2} fill={`url(#${id}-sky)`} />,
      <rect key="sea" x={0} y={Y(CW.horizon)} width={w} height={h - Y(CW.horizon)} fill={`url(#${id}-sea)`} />,
    );
    if (view === "legend") {
      out.push(<circle key="sun" cx={X(0.78)} cy={Y(CW.horizon - 0.015)} r={X(0.11)} fill="#ffd27a" opacity={0.95} />);
      out.push(<rect key="sunsea" x={X(0.68)} y={Y(CW.horizon)} width={X(0.2)} height={Y(0.25)} fill="#ffb35c" opacity={0.25} />);
    }
    // Swell lines running toward the viewer.
    for (let i = 0; i < 14; i++) {
      const ph = (t * 0.18 + i / 14) % 1;
      const fy = CW.horizon + 0.01 + Math.pow(ph, 2.2) * 0.7;
      const x0 = rand(p.seed, `sw${i}`) * 0.5 + 0.35;
      out.push(<line key={`swl${i}`} x1={X(x0)} x2={X(x0 + 0.08 + ph * 0.25)} y1={Y(fy)} y2={Y(fy)} stroke="#ffffff" strokeWidth={f2((1 + ph * 4) * s)} opacity={0.35 * (1 - ph * 0.5)} strokeLinecap="round" />);
    }
    // Far headland (shore/legend): green top, columned cliff face.
    if (view !== "staffa") {
      const top: Pt[] = [];
      for (let i = 0; i <= 12; i++) top.push([X(-0.02 + (0.6 * i) / 12), Y(0.14 + (i / 12) * 0.05 + (rand(p.seed, `hd${i}`) - 0.5) * 0.008)]);
      const face: Pt[] = [...top, [X(0.58), Y(CW.horizon + 0.012)], [X(-0.02), Y(CW.horizon + 0.012)]];
      out.push(<polygon key="hface" points={pts(face)} fill={view === "legend" ? "#2a1d2e" : "#5d5148"} />);
      for (let i = 0; i < 40; i++) {
        const fx = (i / 40) * 0.56;
        out.push(<line key={`hcol${i}`} x1={X(fx)} x2={X(fx)} y1={Y(0.17 + (fx / 0.6) * 0.05)} y2={Y(CW.horizon + 0.01)} stroke={view === "legend" ? "#1a1220" : "#3e352f"} strokeWidth={f2(2 * s)} />);
      }
      out.push(<polyline key="hgrass" points={pts(top)} fill="none" stroke={view === "legend" ? "#3d3a2a" : "#5f8f3a"} strokeWidth={f2(14 * s)} strokeLinejoin="round" />);
    } else {
      // Staffa: a cliff of tall standing columns with a sea cave, filling the upper frame.
      const capY = 0.16;
      const footY = 0.5;
      out.push(<rect key="stbody" x={0} y={Y(capY)} width={w} height={Y(footY - capY)} fill="#3b3a3c" />);
      for (let i = 0; i < 26; i++) {
        const x0 = (i / 26) * 1.0;
        const cw = 1 / 26;
        const yTop = capY + 0.06 + (rand(p.seed, `st${i}`) - 0.5) * 0.02;
        out.push(<rect key={`stc${i}`} x={X(x0)} y={Y(yTop)} width={X(cw) - 2 * s} height={Y(footY - yTop)} fill={i % 2 ? "#4a494c" : "#424145"} />);
        out.push(<line key={`stl${i}`} x1={X(x0)} x2={X(x0)} y1={Y(yTop)} y2={Y(footY)} stroke="#232224" strokeWidth={f2(3 * s)} />);
      }
      // A rubbly layer on top, then grass.
      out.push(<rect key="strub" x={0} y={Y(capY)} width={w} height={Y(0.06)} fill="#5a5048" />);
      out.push(<rect key="stgr" x={0} y={Y(capY - 0.025)} width={w} height={Y(0.03)} rx={X(0.01)} fill="#6f9a43" />);
      // The cave.
      out.push(<path key="cave" d={`M${X(0.5)},${Y(footY)} L${X(0.5)},${Y(0.36)} Q${X(0.62)},${Y(0.26)} ${X(0.74)},${Y(0.36)} L${X(0.74)},${Y(footY)} Z`} fill="#0e0e10" />);
      out.push(<rect key="stsea" x={0} y={Y(footY)} width={w} height={h - Y(footY)} fill={`url(#${id}-sea)`} />);
    }
  }

  // ---------- Column field (shore / legend / staffa foreground) ----------
  if (seaView) {
    const P = proj(w, h);
    const R = 0.3;
    const zMax = view === "staffa" ? 1.9 : 9;
    const edgeX = (Z: number) => {
      const bump = view === "staffa" ? 0 : 0.95 * Math.exp(-Math.pow((Z - 3.2) / 1.3, 2));
      return 1.0 - 0.06 * Z + bump + (view === "staffa" ? -0.1 : 0);
    };
    const dark = view === "legend" ? 0.55 : 0;
    const topCol = (k: number) => mix(mix("#4b4f55", "#6b6f75", k), "#1a1420", dark);
    const sideA = mix("#26282c", "#120d16", dark);
    const sideB = mix("#33363b", "#1a1320", dark);
    const cols: { Z: number; X: number; e: number }[] = [];
    const dz = 1.5 * R;
    for (let j = 0; ; j++) {
      const Z = 0.5 + j * dz * 0.62;
      if (Z > zMax) break;
      const dx = SQ3 * R;
      const xMin = -(0.36 * w) / (0.52 * w) * Z - R * 2;
      for (let i = Math.floor(xMin / dx) - 1; ; i++) {
        const Xc = i * dx + (j % 2 ? dx / 2 : 0);
        const edge = edgeX(Z) + (rand(p.seed, `ed${j}`) - 0.5) * 0.15;
        if (Xc > edge) break;
        const toSea = clamp((edge - Xc) / 1.4, 0, 1);
        const e = 0.08 + 0.34 * toSea + (rand(p.seed, `el${i}:${j}`) - 0.5) * 0.16 * (0.4 + toSea);
        cols.push({ Z, X: Xc, e: Math.max(0.03, e) });
      }
    }
    // A dark basalt base under the land so no sea shows between columns.
    const base: Pt[] = [];
    for (let Z = 0.45; Z <= zMax; Z += 0.25) base.push([P.x(edgeX(Z) + 0.2, Z), P.y(0.02, Z)]);
    base.push([P.x(edgeX(zMax), zMax) - X(1), P.y(0.02, zMax)], [-X(0.1), h + 10], [w, h + 10]);
    out.push(<polygon key="base" points={pts(base)} fill={mix("#1d1f22", "#0c080f", dark)} />);
    // Foam along the sea edge.
    const foam: Pt[] = [];
    for (let Z = 0.6; Z <= Math.min(zMax, 7); Z += 0.2) {
      foam.push([P.x(edgeX(Z) + 0.12 + Math.sin(t * 2.2 + Z * 3) * 0.05, Z), P.y(0.0, Z)]);
    }
    out.push(<polyline key="foam" points={pts(foam)} fill="none" stroke="#ffffff" strokeWidth={f2(22 * s)} opacity={0.85} strokeLinecap="round" strokeLinejoin="round" />);

    cols.sort((a, b) => b.Z - a.Z);
    cols.forEach((c, n) => {
      const v: Pt[] = [];
      const vg: [number, number][] = [];
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI / 3) * k + Math.PI / 6;
        const gx = c.X + R * 0.97 * Math.cos(a);
        const gz = c.Z + R * 0.62 * 0.97 * Math.sin(a);
        vg.push([gx, gz]);
        v.push([P.x(gx, gz), P.y(c.e, gz)]);
      }
      // Near-facing side faces: edges whose midpoint is nearer than the centre (sin > 0 edges are far; k=2,3,4 near in this layout).
      for (let k = 0; k < 6; k++) {
        const k2 = (k + 1) % 6;
        const midZ = (vg[k]![1] + vg[k2]![1]) / 2;
        if (midZ >= c.Z) continue;
        const [gx1, gz1] = vg[k]!;
        const [gx2, gz2] = vg[k2]!;
        const quad: Pt[] = [v[k]!, v[k2]!, [P.x(gx2, gz2), P.y(0, gz2)], [P.x(gx1, gz1), P.y(0, gz1)]];
        out.push(<polygon key={`cs${n}:${k}`} points={pts(quad)} fill={gx1 + gx2 < 2 * c.X ? sideB : sideA} stroke="#0e0f11" strokeWidth={f2(1.2 * s)} />);
      }
      const shade = rand(p.seed, `sh${n}`);
      out.push(<polygon key={`ct${n}`} points={pts(v)} fill={topCol(shade * 0.6 + (c.e > 0.3 ? 0.3 : 0))} stroke="#16171a" strokeWidth={f2(1.6 * s)} />);
      if (c.Z < 3 && dark < 0.5) {
        // A sheen on the near tops (wet from the spray).
        const cx = v.reduce((a, q) => a + q[0], 0) / 6;
        const cy = v.reduce((a, q) => a + q[1], 0) / 6;
        out.push(<ellipse key={`cw${n}`} cx={f2(cx - X(0.01) / c.Z)} cy={f2(cy - Y(0.004) / c.Z)} rx={f2(X(0.03) / c.Z)} ry={f2(Y(0.006) / c.Z)} fill="#ffffff" opacity={0.08 + 0.06 * shade} />);
      }
    });
    // The giant's road (legend): column tops running from the promontory to the horizon.
    if (view === "legend" && p.lay > 0.001) {
      const n = 22;
      for (let i = n - 1; i >= 0; i--) {
        const u = i / n;
        if (u > p.lay) continue;
        const Z = 3.2 + u * 22;
        const Xr = 1.9 + u * 3.2;
        const rr = 0.45;
        const v: Pt[] = [];
        for (let k = 0; k < 6; k++) {
          const a = (Math.PI / 3) * k + Math.PI / 6;
          v.push([P.x(Xr + rr * Math.cos(a), Z + rr * 0.62 * Math.sin(a)), P.y(0.12, Z + rr * 0.62 * Math.sin(a))]);
        }
        out.push(<polygon key={`rd${i}`} points={pts(v)} fill="#3a2a3e" stroke="#ffb35c" strokeWidth={f2(2.5 * s)} />);
      }
    }
    // The giant (legend): a black stick silhouette standing in the sea, lowering a column.
    if (view === "legend" && p.giant > 0.001) {
      const g = ease(p.giant);
      const gx = X(0.74);
      const feet = Y(0.5);
      const H = Y(0.36);
      const rise = (1 - g) * H * 0.6;
      const lw = 16 * s;
      const hy = feet - H + rise;
      const sway = Math.sin(t * 1.4) * 0.03;
      const handX = gx - X(0.17);
      const handY = hy + H * (0.45 + 0.08 * Math.sin(t * 1.4));
      out.push(
        <g key="giant" opacity={g}>
          <line x1={gx} y1={hy + H * 0.18} x2={gx + X(sway)} y2={hy + H * 0.62} stroke="#0d0910" strokeWidth={f2(lw)} strokeLinecap="round" />
          <line x1={gx + X(sway)} y1={hy + H * 0.62} x2={gx - X(0.07)} y2={feet + rise} stroke="#0d0910" strokeWidth={f2(lw)} strokeLinecap="round" />
          <line x1={gx + X(sway)} y1={hy + H * 0.62} x2={gx + X(0.07)} y2={feet + rise} stroke="#0d0910" strokeWidth={f2(lw)} strokeLinecap="round" />
          <line x1={gx} y1={hy + H * 0.28} x2={handX} y2={handY} stroke="#0d0910" strokeWidth={f2(lw)} strokeLinecap="round" />
          <line x1={gx} y1={hy + H * 0.28} x2={gx + X(0.13)} y2={hy + H * 0.42} stroke="#0d0910" strokeWidth={f2(lw)} strokeLinecap="round" />
          <circle cx={gx} cy={hy + H * 0.09} r={H * 0.09} fill="#0d0910" />
          <rect x={handX - X(0.035)} y={handY - Y(0.01)} width={X(0.07)} height={Y(0.16)} rx={X(0.005)} fill="#1c1420" stroke="#ffb35c" strokeWidth={f2(2 * s)} />
          <rect x={gx - X(0.12)} y={feet + rise - Y(0.008)} width={X(0.24)} height={Y(0.016)} rx={Y(0.008)} fill="#ffffff" opacity={0.35} />
        </g>,
      );
    }

    // ---------- The breaking wave (shore / staffa) ----------
    if (view !== "legend" && p.wave > 0.001) {
      const W = p.wave;
      const ph = ((t + 0.8) / 2.0) % 1;
      const impact: Pt = view === "staffa" ? [X(0.62), Y(0.46)] : [X(0.66), Y(0.42)];
      if (ph < 0.55) {
        // The swell rises and runs in from the right, its lip curling over.
        const k = ph / 0.55;
        const crestX = X(0.98) - (X(0.98) - impact[0] - X(0.04)) * k;
        const crestH = Y(0.08 + 0.14 * k) * W;
        const baseY = impact[1] + Y(0.09);
        const lip = crestH * 0.45;
        const body = `M${X(1.1)},${baseY + Y(0.05)} L${X(1.1)},${baseY - crestH * 0.55} Q${crestX + X(0.12)},${baseY - crestH * 1.05} ${crestX},${baseY - crestH} Q${crestX - lip},${baseY - crestH * 0.85} ${crestX - lip * 0.7},${baseY - crestH * 0.45} Q${crestX - X(0.02)},${baseY - crestH * 0.6} ${crestX + X(0.02)},${baseY - crestH * 0.35} Q${crestX + X(0.03)},${baseY} ${crestX - X(0.1)},${baseY + Y(0.05)} Z`;
        out.push(<path key="wbody" d={body} fill="#2c8db0" stroke="#e9f7ff" strokeWidth={f2(6 * s)} strokeLinejoin="round" />);
        out.push(<path key="wface" d={`M${crestX + X(0.05)},${baseY - crestH * 0.7} Q${crestX + X(0.15)},${baseY - crestH * 0.3} ${X(1.1)},${baseY - crestH * 0.2}`} fill="none" stroke="#7fd0ea" strokeWidth={f2(10 * s)} opacity={0.7} />);
        out.push(<path key="wlip" d={`M${crestX + X(0.1)},${baseY - crestH * 1.02} Q${crestX},${baseY - crestH * 1.08} ${crestX - lip * 0.6},${baseY - crestH * 0.6}`} fill="none" stroke="#ffffff" strokeWidth={f2(14 * s)} strokeLinecap="round" />);
      }
      // Crash: spray bursts up and over the columns; foam washes across the edge.
      const c = (ph - 0.5) / 0.45;
      if (c > 0 && c < 1) {
        for (let i = 0; i < 70; i++) {
          const a = Math.PI * (0.55 + 0.55 * rand(p.seed, `sa${i}`));
          const v = (0.25 + 0.75 * rand(p.seed, `sv${i}`)) * W;
          const u = c * (0.7 + 0.3 * rand(p.seed, `su${i}`));
          const x = impact[0] + Math.cos(a) * v * X(0.55) * u;
          const y = impact[1] - Math.sin(a) * v * Y(0.42) * u + Y(0.35) * u * u;
          const r = (6 + 16 * rand(p.seed, `sr${i}`)) * s * (1 - c * 0.5);
          out.push(<circle key={`sp${i}`} cx={f2(x)} cy={f2(y)} r={f2(r)} fill="#ffffff" opacity={f2(0.9 * (1 - c))} />);
        }
        const big = 1 - Math.abs(c - 0.3) / 0.7;
        out.push(<ellipse key="burst" cx={impact[0] - X(0.04) * c} cy={impact[1] - Y(0.08) * c} rx={X(0.2) * W * clamp(big, 0, 1)} ry={Y(0.09) * W * clamp(big, 0, 1)} fill="#ffffff" opacity={0.55 * clamp(big, 0, 1)} />);
        const wash = smooth(0.05, 0.6, c) * (1 - smooth(0.6, 1, c));
        out.push(<path key="wash" d={`M${impact[0] + X(0.05)},${impact[1] + Y(0.07)} Q${impact[0] - X(0.25) * wash},${impact[1] + Y(0.02)} ${impact[0] - X(0.38) * wash},${impact[1] + Y(0.12)} Q${impact[0] - X(0.1)},${impact[1] + Y(0.16)} ${impact[0] + X(0.05)},${impact[1] + Y(0.12)} Z`} fill="#ffffff" opacity={0.7 * wash * W} />);
      }
    }
  }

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

  // A big "?" over the gap (map).
  if (p.ask > 0.001) {
    const k = ease(p.ask) * (1 + 0.06 * Math.sin(t * 6));
    out.push(
      <text key="ask" x={X(0.5)} y={Y(0.47)} fontSize={f2(X(0.22) * k)} textAnchor="middle" fill="#ffd166" stroke="#16161a" strokeWidth={f2(8 * s)} paintOrder="stroke" fontWeight={900} fontFamily="Big Shoulders Display, sans-serif">
        ?
      </text>,
    );
  }

  return <g>{out}</g>;
};
