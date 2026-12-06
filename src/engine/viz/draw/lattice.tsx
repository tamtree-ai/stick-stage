/** `lattice`: the new lock. Lamp posts on a grid; find the nearest one to a dropped point. Easy flat, hard in fog and many directions. */
import React from "react";
import { mix } from "../../lib/color";
import { f2 } from "../../lib/math";
import { rand } from "../../lib/seed";
import type { LatticeP } from "../paramsPrimes";
import { phase, Txt, type DrawProps } from "./common";

type P3 = { x: number; y: number; z: number };

export const Lattice: React.FC<DrawProps<LatticeP> & { fs: number }> = ({ p, w, h, theme, fontFamily, reveal, t, unit, fs }) => {
  const sw = theme.stroke * unit;
  const cx = w / 2;
  const cy = h * 0.52;
  const span = 5;
  const gap = Math.min(w, h) / (span * 2 + 1.5);
  const yaw = p.tilt * 0.65 + p.tilt * 0.08 * Math.sin(t * 0.4);
  const pitch = p.tilt * 0.55;
  const proj = (q: P3) => {
    const x1 = q.x * Math.cos(yaw) - q.z * Math.sin(yaw);
    const z1 = q.x * Math.sin(yaw) + q.z * Math.cos(yaw);
    const y1 = q.y * Math.cos(pitch) - z1 * Math.sin(pitch);
    const z2 = q.y * Math.sin(pitch) + z1 * Math.cos(pitch);
    const k = 1 / (1 + z2 * 0.05);
    return { x: cx + x1 * gap * k, y: cy + y1 * gap * k, k, depth: z2 };
  };
  const layers = p.tilt > 0.02 ? [-2, -1, 0, 1, 2] : [0];
  const target: P3 = { x: 0.38 + rand(p.seed, "tx") * 0.2, y: -0.31 - rand(p.seed, "ty") * 0.15, z: 0.22 * p.tilt };
  const posts: { q: P3; s: ReturnType<typeof proj>; d: number }[] = [];
  for (const z of layers)
    for (let i = -span; i <= span; i++)
      for (let j = -span + 1; j <= span - 1; j++) {
        const q = { x: i, y: j, z };
        const d = Math.hypot(q.x - target.x, q.y - target.y, q.z - target.z);
        posts.push({ q, s: proj(q), d });
      }
  posts.sort((a, b) => b.s.depth - a.s.depth);
  const nearest = posts.reduce((a, b) => (b.d < a.d ? b : a));
  const amber = theme.highlight;
  const on = phase(reveal, 0, 0.6);
  const fogged = (d: number) => Math.max(0.04, 1 - p.fog * Math.min(1, d / 2.6));
  const ts = proj(target);
  const findOn = phase(p.find, 0, 0.35);
  const lineOn = phase(p.find, 0.35, 1);
  const dirs = Math.round(p.fan * 70);
  const lost = p.fog > 0.5;
  return (
    <g opacity={on}>
      {Array.from({ length: dirs }, (_, i) => {
        const a = rand(p.seed, `a${i}`) * Math.PI * 2;
        const len = Math.min(w, h) * (0.35 + 0.25 * rand(p.seed, `l${i}`));
        return <line key={`f${i}`} x1={f2(cx)} y1={f2(cy)} x2={f2(cx + Math.cos(a) * len)} y2={f2(cy + Math.sin(a) * len)} stroke={theme.a[0]} strokeWidth={f2(sw * 0.25)} opacity={0.25} />;
      })}
      {posts.map(({ q, s, d }, i) => {
        const o = fogged(d) * (q.z === 0 ? 1 : 0.55 + 0.45 * p.tilt);
        const r = gap * 0.12 * s.k;
        const glow = 0.5 + 0.5 * Math.sin(t * 1.6 + i * 0.7);
        return (
          <g key={`p${q.x}:${q.y}:${q.z}`} opacity={o}>
            <circle cx={f2(s.x)} cy={f2(s.y)} r={f2(r * 2.4)} fill={mix(amber, theme.ink, 0.5)} opacity={0.1 + 0.06 * glow} />
            <circle cx={f2(s.x)} cy={f2(s.y)} r={f2(r)} fill={mix(amber, theme.ink, 0.45)} />
          </g>
        );
      })}
      {p.fog > 0
        ? Array.from({ length: 7 }, (_, i) => {
            const fx = w * rand(p.seed, `fx${i}`) + Math.sin(t * 0.3 + i) * w * 0.05;
            const fy = h * rand(p.seed, `fy${i}`);
            return <ellipse key={`fog${i}`} cx={f2(fx)} cy={f2(fy)} rx={f2(w * 0.3)} ry={f2(h * 0.18)} fill={theme.ink} opacity={0.05 * p.fog} />;
          })
        : null}
      {findOn > 0 ? (
        <g>
          {lineOn > 0
            ? (lost ? posts.filter((x) => x.d < 1.6).slice(0, 4) : [nearest]).map(({ s }, i) => (
                <line key={`c${i}`} x1={f2(ts.x)} y1={f2(ts.y)} x2={f2(ts.x + (s.x - ts.x) * lineOn)} y2={f2(ts.y + (s.y - ts.y) * lineOn)} stroke={lost ? theme.muted : theme.truth} strokeWidth={f2(sw * 0.6)} strokeDasharray={lost ? `${f2(sw)} ${f2(sw)}` : undefined} strokeLinecap="round" />
              ))
            : null}
          {lineOn > 0.95 && !lost ? <circle cx={f2(nearest.s.x)} cy={f2(nearest.s.y)} r={f2(gap * 0.3)} fill="none" stroke={theme.truth} strokeWidth={f2(sw * 0.7)} /> : null}
          <circle cx={f2(ts.x)} cy={f2(ts.y)} r={f2(gap * 0.13 * findOn)} fill={theme.myth} />
          <circle cx={f2(ts.x)} cy={f2(ts.y)} r={f2(gap * (0.22 + 0.05 * Math.sin(t * 4)) * findOn)} fill="none" stroke={theme.myth} strokeWidth={f2(sw * 0.5)} />
          {lost && lineOn > 0.9 ? <Txt fontFamily={fontFamily} x={ts.x} y={ts.y - gap * 0.6} size={fs * 1.3} color={theme.ink} halo={theme.paper}>?</Txt> : null}
        </g>
      ) : null}
      {p.dims && p.fan > 0 ? (
        <Txt fontFamily={fontFamily} x={w / 2} y={h * 0.06} size={fs * 1.1} color={theme.a[0]} halo={theme.paper} role="digits" opacity={phase(p.fan, 0.3, 1)}>{p.dims}</Txt>
      ) : null}
    </g>
  );
};
