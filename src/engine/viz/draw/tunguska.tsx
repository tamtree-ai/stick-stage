/**
 * Series 008 (Tunguska pilot): `taiga`, a top-down forest flattened outward from one point, and
 * `airburst`, the side view that explains it (straight down at the centre, from the side elsewhere).
 * Both are pure functions of their params (tween them) and the seed.
 */
import React from "react";
import { mix } from "../../lib/color";
import { clamp, f2 } from "../../lib/math";
import { rand } from "../../lib/seed";
import type { AirburstP, TaigaP } from "../paramsTunguska";
import { Arrow, Txt, type DrawProps } from "./common";

const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);

const MOSS = "#1b2a20";
const CROWN = "#2f5a3a";
const CROWN_LIT = "#4f7f55";
const CROWN_DOWN = "#3c5a3e";
const TRUNK = "#9b8a70";
const CHAR = "#151210";
const EMBER = "#ff9a4d";
const WATER = "#3d6f86";
const STUMP = "#6b4a2c";

export const Taiga: React.FC<DrawProps<TaigaP>> = ({ p, w, h, unit, reveal }) => {
  const cx = w / 2;
  const cy = h / 2;
  const half = Math.hypot(w, h) / 2;
  const front = p.blast * half * 1.05;
  const keep = p.keep * half;
  const zoom = p.zoom;
  // Trees are scattered over the area the camera can see at zoom 1, a little beyond the edges.
  const s = unit * 3.2;
  const axis = (p.axis * Math.PI) / 180;
  const down: React.ReactNode[] = [];
  const up: React.ReactNode[] = [];
  const marks: React.ReactNode[] = [];
  for (let i = 0; i < p.density; i++) {
    const x = (rand(p.seed, `x${i}`) * 1.2 - 0.1) * w;
    const y = (rand(p.seed, `y${i}`) * 1.2 - 0.1) * h;
    const size = 0.7 + rand(p.seed, `s${i}`) * 0.6;
    const dx = x - cx;
    const dy = y - cy;
    const d = Math.hypot(dx, dy);
    const radial = Math.atan2(dy, dx);
    // Butterfly: directions lean a little toward the trajectory axis, plus a seeded wobble.
    const a = radial + 0.12 * Math.sin(2 * (radial - axis)) + (rand(p.seed, `j${i}`) - 0.5) * 0.18;
    if (d <= keep && front > d) {
      const bare = clamp(p.strip, 0, 1);
      up.push(<circle key={`k${i}`} cx={f2(x)} cy={f2(y)} r={f2((5 * size * (1 - bare) + 2.4 * bare) * s)} fill={mix(CROWN, CHAR, bare)} />);
      if (bare > 0) up.push(<circle key={`kr${i}`} cx={f2(x)} cy={f2(y)} r={f2(4.2 * s)} fill="none" stroke={EMBER} strokeWidth={f2(0.8 * s)} opacity={0.4 * bare} />);
    } else if (d < front) {
      const fall = clamp((front - d) / (40 * s), 0, 1);
      const L = 15 * size * fall * s;
      const ex = x + Math.cos(a) * L;
      const ey = y + Math.sin(a) * L;
      down.push(<line key={`t${i}`} x1={f2(x)} y1={f2(y)} x2={f2(ex)} y2={f2(ey)} stroke={TRUNK} strokeWidth={f2(2.1 * s)} strokeLinecap="round" />);
      down.push(<circle key={`c${i}`} cx={f2(ex)} cy={f2(ey)} r={f2(2.6 * size * s)} fill={CROWN_DOWN} />);
      if (p.arrows > 0 && i % 9 === 0 && d > keep * 1.2) {
        marks.push(
          <g key={`a${i}`} opacity={p.arrows}>
            <Arrow x1={ex} y1={ey} x2={ex + Math.cos(a) * 9 * s} y2={ey + Math.sin(a) * 9 * s} color={EMBER} width={1.6 * s} head={5 * s} />
          </g>,
        );
      }
    } else {
      up.push(<circle key={`u${i}`} cx={f2(x)} cy={f2(y)} r={f2(5 * size * s)} fill={CROWN} />);
      up.push(<circle key={`ul${i}`} cx={f2(x - 1.3 * s)} cy={f2(y - 1.3 * s)} r={f2(2.4 * size * s)} fill={CROWN_LIT} />);
    }
  }
  const bog = clamp(p.bog, 0, 1);
  const stump = clamp(p.stump, 0, 1);
  return (
    <g opacity={clamp(reveal * 2, 0, 1)}>
      <defs>
        <clipPath id={`taiga-${p.seed}`}>
          <rect x={0} y={0} width={f2(w)} height={f2(h)} />
        </clipPath>
      </defs>
      <g clipPath={`url(#taiga-${p.seed})`}>
        <rect x={0} y={0} width={f2(w)} height={f2(h)} fill={MOSS} />
        <g transform={`translate(${f2(cx)} ${f2(cy)}) scale(${f2(zoom)}) translate(${f2(-cx)} ${f2(-cy)})`}>
          {down}
          {up}
          {marks}
          {stump > 0 ? (
            <g opacity={stump}>
              <circle cx={f2(cx)} cy={f2(cy)} r={f2(9 * s)} fill={STUMP} />
              {[2.5, 5, 7.5].map((r) => (
                <circle key={r} cx={f2(cx)} cy={f2(cy)} r={f2(r * s)} fill="none" stroke={mix(STUMP, CHAR, 0.5)} strokeWidth={f2(0.7 * s)} />
              ))}
            </g>
          ) : null}
          {bog > 0 ? <ellipse cx={f2(cx)} cy={f2(cy)} rx={f2(keep * 1.25 * bog)} ry={f2(keep * 0.8 * bog)} fill={WATER} opacity={0.92} /> : null}
          {p.ring && p.blast > 0 && p.blast < 1 ? (
            <circle cx={f2(cx)} cy={f2(cy)} r={f2(front)} fill="none" stroke="#ffc88c" strokeWidth={f2((3 * s) / zoom)} opacity={0.6 * (1 - p.blast)} />
          ) : null}
        </g>
      </g>
    </g>
  );
};

/** Side view. The ground line sits at the bottom of the box; the burst point is `height` above it. */
export const Airburst: React.FC<DrawProps<AirburstP> & { fs: number }> = ({ p, w, h, theme, t, unit, fontFamily, fs, reveal }) => {
  const s = unit * 3;
  const gy = h * 0.96;
  const bx = w * 0.5;
  const by = gy - p.height * h;
  const items: React.ReactNode[] = [];
  const front = p.wave * Math.hypot(w, h) * 1.1;
  const keepPx = p.keep * w;
  if (p.ground === "forest") {
    const n = 13;
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n) * w + (rand(p.seed, `x${i}`) - 0.5) * (w / n) * 0.6;
      const dx = x - bx;
      const dist = Math.hypot(dx, gy - by);
      const hit = front > dist;
      const under = Math.abs(dx) < keepPx;
      const lean = hit && !under ? Math.sign(dx) * Math.min(1.45, (front - dist) / (40 * s)) : 0;
      const th = h * (0.17 + rand(p.seed, `h${i}`) * 0.08);
      const cw = th * 0.24;
      const bare = hit && under;
      items.push(
        <g key={`t${i}`} transform={`translate(${f2(x)} ${f2(gy)}) rotate(${f2((lean * 180) / Math.PI)})`}>
          <line x1={0} y1={0} x2={0} y2={f2(-th)} stroke={bare ? CHAR : mix(TRUNK, CHAR, 0.4)} strokeWidth={f2((bare ? 2.6 : 2.2) * s)} strokeLinecap="round" />
          {bare ? (
            <g stroke={CHAR} strokeWidth={f2(1.3 * s)} strokeLinecap="round">
              <line x1={0} y1={f2(-th * 0.55)} x2={f2(cw * 0.45)} y2={f2(-th * 0.62)} />
              <line x1={0} y1={f2(-th * 0.75)} x2={f2(-cw * 0.4)} y2={f2(-th * 0.82)} />
            </g>
          ) : (
            <polygon points={`${f2(-cw)},${f2(-th * 0.3)} 0,${f2(-th * 1.1)} ${f2(cw)},${f2(-th * 0.3)}`} fill={CROWN} stroke={mix(CROWN, CHAR, 0.4)} strokeWidth={f2(0.6 * s)} />
          )}
        </g>,
      );
    }
  } else {
    const n = 9;
    for (let b = 0; b < n; b++) {
      const bw = (w / n) * (0.7 + rand(p.seed, `w${b}`) * 0.2);
      const x0 = (b / n) * w + (w / n - bw) / 2;
      const bh = h * (0.22 + rand(p.seed, `h${b}`) * 0.25);
      items.push(<rect key={`b${b}`} x={f2(x0)} y={f2(gy - bh)} width={f2(bw)} height={f2(bh)} fill="#121524" stroke="#2a3050" strokeWidth={f2(0.6 * s)} />);
      for (let r = 0; r < Math.floor(bh / (12 * s)) - 1; r++)
        for (let c = 0; c < 3; c++) {
          if (rand(p.seed, `l${b}:${r}:${c}`) < 0.4) continue;
          const wx = x0 + bw * (0.15 + c * 0.28);
          const wy = gy - bh + 8 * s + r * 12 * s;
          const dist = Math.hypot(wx - bx, wy - by);
          const k = clamp((front - dist) / (60 * s), 0, 1);
          if (k <= 0) {
            items.push(<rect key={`w${b}:${r}:${c}`} x={f2(wx)} y={f2(wy)} width={f2(5 * s)} height={f2(6 * s)} fill="#f2c45a" opacity={0.75 + 0.2 * Math.sin(t * 2 + r + c)} />);
          } else {
            // The window blows in: glass shards fly away from the burst.
            const a0 = Math.atan2(wy - by, wx - bx);
            for (let g = 0; g < 3; g++) {
              const a = a0 + (rand(p.seed, `g${b}:${r}:${c}:${g}`) - 0.5) * 0.9;
              const d = easeOut(k) * (20 + rand(p.seed, `d${b}:${r}:${c}:${g}`) * 40) * s;
              items.push(<rect key={`g${b}:${r}:${c}:${g}`} x={f2(wx + Math.cos(a) * d)} y={f2(wy + Math.sin(a) * d)} width={f2(2.4 * s)} height={f2(2.4 * s)} fill="#cfe8ff" opacity={1 - k * 0.8} />);
            }
          }
        }
    }
  }
  // The rock: from the upper left to the burst point, trailing light. Gone once it bursts.
  const k = easeOut(p.drop);
  const sx = -w * 0.1;
  const sy = -h * 0.05;
  const rx = sx + (bx - sx) * k;
  const ry = sy + (by - sy) * k;
  const ang = Math.atan2(by - sy, bx - sx);
  const tail = 0.55 * Math.min(w, h);
  const rock =
    p.drop > 0 && p.burst < 0.05 ? (
      <g>
        <defs>
          <linearGradient id={`trail-${p.seed}`} x1={f2(rx)} y1={f2(ry)} x2={f2(rx - Math.cos(ang) * tail)} y2={f2(ry - Math.sin(ang) * tail)} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#e6f3ff" stopOpacity={0.95} />
            <stop offset="1" stopColor="#8fc6ff" stopOpacity={0} />
          </linearGradient>
          <radialGradient id={`head-${p.seed}`}>
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.35" stopColor="#a8d4ff" stopOpacity={0.8} />
            <stop offset="1" stopColor="#8fc6ff" stopOpacity={0} />
          </radialGradient>
        </defs>
        <line x1={f2(rx)} y1={f2(ry)} x2={f2(rx - Math.cos(ang) * tail)} y2={f2(ry - Math.sin(ang) * tail)} stroke={`url(#trail-${p.seed})`} strokeWidth={f2(7 * s)} strokeLinecap="round" />
        <circle cx={f2(rx)} cy={f2(ry)} r={f2(24 * s)} fill={`url(#head-${p.seed})`} />
      </g>
    ) : null;
  const b = clamp(p.burst, 0, 1);
  const flash =
    b > 0 ? (
      <g>
        <defs>
          <radialGradient id={`burst-${p.seed}`}>
            <stop offset="0" stopColor="#fff6e6" stopOpacity={1 - b * 0.5} />
            <stop offset="0.5" stopColor="#ffb36b" stopOpacity={0.6 * (1 - b * 0.6)} />
            <stop offset="1" stopColor={EMBER} stopOpacity={0} />
          </radialGradient>
        </defs>
        <circle cx={f2(bx)} cy={f2(by)} r={f2((40 + easeOut(b) * 110) * s)} fill={`url(#burst-${p.seed})`} opacity={1 - 0.9 * clamp(p.wave, 0, 1)} />
      </g>
    ) : null;
  const ring =
    p.wave > 0 && p.wave < 1 ? <circle cx={f2(bx)} cy={f2(by)} r={f2(front)} fill="none" stroke="#ffd2a0" strokeWidth={f2(2.4 * s)} opacity={0.5 * (1 - p.wave)} /> : null;
  const arrows =
    p.arrows > 0 ? (
      <g opacity={p.arrows}>
        {[-0.36, -0.2, 0, 0.2, 0.36].map((f) => {
          const tx = bx + f * w;
          const centre = Math.abs(f) < 0.05;
          const ex = bx + (tx - bx) * easeOut(p.arrows);
          const ey = by + (gy - 60 * s - by) * easeOut(p.arrows);
          return <Arrow key={f} x1={bx} y1={by + 26 * s} x2={ex} y2={ey} color={centre ? EMBER : "#ffdcb4"} width={(centre ? 4 : 2.6) * s} head={(centre ? 14 : 10) * s} />;
        })}
      </g>
    ) : null;
  const labelOn = p.label && b > 0.5 ? clamp((b - 0.5) * 4, 0, 1) : 0;
  return (
    <g opacity={clamp(reveal * 2, 0, 1)}>
      <rect x={0} y={f2(gy)} width={f2(w)} height={f2(h - gy)} fill={p.ground === "forest" ? "#22301f" : "#0b0d18"} />
      {rock}
      {flash}
      {ring}
      {items}
      {arrows}
      {labelOn > 0 ? (
        <g opacity={labelOn}>
          <line x1={f2(w * 0.08)} y1={f2(by)} x2={f2(w * 0.08)} y2={f2(gy)} stroke="#8fc6ff" strokeWidth={f2(1.6 * s)} strokeDasharray={`${f2(5 * s)} ${f2(5 * s)}`} />
          <line x1={f2(w * 0.08)} y1={f2(by)} x2={f2(bx - 40 * s)} y2={f2(by)} stroke="#8fc6ff" strokeWidth={f2(1.2 * s)} strokeDasharray={`${f2(3 * s)} ${f2(5 * s)}`} opacity={0.6} />
          <Txt x={w * 0.12} y={(by + gy) / 2} size={fs * 1.05} color={theme.dark ? "#cfe8ff" : theme.ink} halo={theme.paper} anchor="start" role="digits" fontFamily={fontFamily}>
            {p.label!}
          </Txt>
        </g>
      ) : null}
    </g>
  );
};
