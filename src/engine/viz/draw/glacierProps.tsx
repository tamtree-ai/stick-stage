/**
 * Series 011 (Blood Falls): the props drawn over the `glacier` scene. `GlacierKit` (the radar sled and
 * the 1911 sledge) sits inside the sepia group; `GlacierOverlays` (lens, thermometer, drop, "?", nail)
 * sits over everything. Split out of glacier.tsx to keep each file under ~300 lines.
 */
import React from "react";
import { clamp, f2 } from "../../lib/math";
import { rand } from "../../lib/seed";
import type { GlacierP } from "../paramsGlacier";
import { GL } from "../glacierGeom";
import { Txt } from "./common";

const ease = (x: number) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);

export type GlacierCtx = { p: GlacierP; w: number; h: number; t: number; s: number; id: string; fontFamily?: string };

export const GlacierKit: React.FC<GlacierCtx> = ({ p, w, h, t, s }) => {
  const X = (fx: number) => fx * w;
  const Y = (fy: number) => fy * h;

  // Radar sled on the glacier top, pulses running down into the ice.
  const radarOut: React.ReactNode[] = [];
  if (p.radar > 0) {
    const sx = X(0.12 + 0.76 * clamp(p.radar, 0, 1));
    const sy = Y((GL.top + GL.lip) / 2);
    for (let k = 0; k < 4; k++) {
      const ph = (t * 1.1 + k / 4) % 1;
      const R = X(0.04 + 0.3 * ph);
      radarOut.push(<path key={`rd${k}`} d={`M${f2(sx - R)},${f2(sy)} A${f2(R)},${f2(R * 1.1)} 0 0 0 ${f2(sx + R)},${f2(sy)}`} fill="none" stroke="#ffd166" strokeWidth={f2(4 * s)} opacity={(1 - ph) * 0.9} />);
    }
    radarOut.push(
      <g key="sled">
        <rect x={f2(sx - X(0.05))} y={f2(sy - Y(0.018))} width={f2(X(0.1))} height={f2(Y(0.014))} rx={f2(4 * s)} fill="#e8553b" stroke="#16161a" strokeWidth={f2(2 * s)} />
        <line x1={f2(sx - X(0.06))} y1={f2(sy - Y(0.002))} x2={f2(sx + X(0.065))} y2={f2(sy - Y(0.002))} stroke="#16161a" strokeWidth={f2(3 * s)} strokeLinecap="round" />
        <line x1={f2(sx + X(0.03))} y1={f2(sy - Y(0.018))} x2={f2(sx + X(0.03))} y2={f2(sy - Y(0.045))} stroke="#16161a" strokeWidth={f2(2.5 * s)} />
        <circle cx={f2(sx + X(0.03))} cy={f2(sy - Y(0.047))} r={f2(5 * s)} fill={Math.sin(t * 8) > 0 ? "#ffd166" : "#ff4d4d"} />
      </g>,
    );
  }

  // The 1911 sledge on the lake ice.
  const sl = clamp(p.sledge, 0, 1);
  const sledX = X(0.84);
  const sledY = Y(GL.ground - 0.012);

  return (
    <>
      {radarOut}
      {sl > 0 ? (
        <g opacity={sl}>
          <path d={`M${f2(sledX - X(0.08))},${f2(sledY)} L${f2(sledX + X(0.07))},${f2(sledY)} q${f2(X(0.02))},0 ${f2(X(0.025))},${f2(-Y(0.01))}`} stroke="#3a2a1c" strokeWidth={f2(4 * s)} fill="none" strokeLinecap="round" />
          <rect x={f2(sledX - X(0.07))} y={f2(sledY - Y(0.03))} width={f2(X(0.13))} height={f2(Y(0.024))} rx={f2(3 * s)} fill="#8c6a48" stroke="#3a2a1c" strokeWidth={f2(2 * s)} />
          <line x1={f2(sledX + X(0.05))} y1={f2(sledY - Y(0.03))} x2={f2(sledX + X(0.05))} y2={f2(sledY - Y(0.1))} stroke="#3a2a1c" strokeWidth={f2(3 * s)} />
          <path d={`M${f2(sledX + X(0.05))},${f2(sledY - Y(0.1))} l${f2(X(0.06))},${f2(Y(0.012) + Math.sin(t * 5) * 3 * s)} l${f2(-X(0.06))},${f2(Y(0.014))} Z`} fill="#c8102e" />
        </g>
      ) : null}
    </>
  );
};

export const GlacierOverlays: React.FC<GlacierCtx> = ({ p, w, h, t, s, id, fontFamily }) => {
  const X = (fx: number) => fx * w;
  const Y = (fy: number) => fy * h;
  // The 1911 guess: a magnifier over the foot of the falls, red algae dots blooming inside.
  const algae = ease(p.algae);
  const lens = { x: X(0.8), y: Y(0.48), r: X(0.13) * algae };
  const algaeDots: React.ReactNode[] = [];
  for (let i = 0; i < 40 && algae > 0.05; i++) {
    const a = rand(p.seed, `ag${i}`) * Math.PI * 2;
    const rr = Math.sqrt(rand(p.seed, `agr${i}`)) * lens.r * 0.85;
    const k = clamp(algae * 40 - i * 0.7, 0, 1);
    algaeDots.push(<circle key={`ag${i}`} cx={f2(lens.x + Math.cos(a) * rr + Math.sin(t * 2 + i) * 2 * s)} cy={f2(lens.y + Math.sin(a) * rr)} r={f2((5 + 5 * rand(p.seed, `ags${i}`)) * s * k)} fill="#d7263d" stroke="#7a0f1d" strokeWidth={f2(1.4 * s)} />);
  }

  // Thermometer.
  const th = clamp(p.thermo, 0, 1);
  const tx = X(0.83);
  const tTop = Y(0.25);
  const tBot = Y(0.44);
  const level = tBot - (tBot - tTop) * (0.85 - 0.7 * ease(th));

  // A drop falling and freezing.
  const dr = clamp(p.drop, 0, 1);
  const dx = X(0.47);
  const dy = Y(0.25 + 0.17 * ease(dr));
  const frozen = dr > 0.6;

  const nail = ease(p.nail);
  const nx = X(0.84);
  const ny = Y(0.27);
  const nr = X(0.12) * nail;

  return (
    <>
      <defs>
      <clipPath id={`${id}-lens`}>
        <circle cx={f2(lens.x)} cy={f2(lens.y)} r={f2(Math.max(0, lens.r))} />
      </clipPath>
      </defs>
      {algae > 0.01 ? (
        <g>
          <line x1={f2(lens.x + lens.r * 0.7)} y1={f2(lens.y + lens.r * 0.7)} x2={f2(lens.x + lens.r * 1.35)} y2={f2(lens.y + lens.r * 1.35)} stroke="#3a2a1c" strokeWidth={f2(14 * s * algae)} strokeLinecap="round" />
          <g clipPath={`url(#${id}-lens)`}>
            <circle cx={f2(lens.x)} cy={f2(lens.y)} r={f2(lens.r)} fill="#f2c9bd" />
            {algaeDots}
          </g>
          <circle cx={f2(lens.x)} cy={f2(lens.y)} r={f2(lens.r)} fill="none" stroke="#16161a" strokeWidth={f2(7 * s)} />
          <circle cx={f2(lens.x)} cy={f2(lens.y)} r={f2(lens.r * 0.92)} fill="none" stroke="#ffffff" strokeWidth={f2(2 * s)} opacity={0.5} />
        </g>
      ) : null}
      {th > 0 ? (
        <g opacity={clamp(th * 4, 0, 1)}>
          <rect x={f2(tx - X(0.06))} y={f2(tTop - Y(0.02))} width={f2(X(0.12))} height={f2(tBot - tTop + Y(0.075))} rx={f2(X(0.03))} fill="#16213a" />
          <rect x={f2(tx - X(0.016))} y={f2(tTop)} width={f2(X(0.032))} height={f2(tBot - tTop)} rx={f2(X(0.016))} fill="#ffffff" />
          <rect x={f2(tx - X(0.009))} y={f2(level)} width={f2(X(0.018))} height={f2(tBot - level)} fill="#4cc9f0" />
          <circle cx={f2(tx)} cy={f2(tBot + Y(0.015))} r={f2(X(0.03))} fill="#4cc9f0" stroke="#ffffff" strokeWidth={f2(4 * s)} />
          {th > 0.85 ? (
            <Txt x={tx} y={tTop - Y(0.045)} size={X(0.06)} color="#ffffff" halo="#16213a" anchor="middle" weight={800} role="digits" fontFamily={fontFamily}>
              {p.thermoLabel}
            </Txt>
          ) : null}
        </g>
      ) : null}
      {dr > 0 && dr < 1 ? (
        frozen ? (
          <path d={`M${f2(dx)},${f2(dy - 16 * s)} l${f2(14 * s)},${f2(8 * s)} l0,${f2(16 * s)} l${f2(-14 * s)},${f2(8 * s)} l${f2(-14 * s)},${f2(-8 * s)} l0,${f2(-16 * s)} Z`} fill="#f2fbff" stroke="#4a86a8" strokeWidth={f2(3 * s)} />
        ) : (
          <path d={`M${f2(dx)},${f2(dy - 22 * s)} q${f2(14 * s)},${f2(20 * s)} 0,${f2(30 * s)} q${f2(-14 * s)},${f2(-10 * s)} 0,${f2(-30 * s)} Z`} fill="#6cc4ea" stroke="#2a6e94" strokeWidth={f2(2.5 * s)} />
        )
      ) : null}
      {p.ask > 0 ? (
        <Txt x={X(0.5)} y={Y(0.44) + Math.sin(t * 5) * 6 * s} size={X(0.2) * ease(p.ask)} color="#ffd166" halo="#16161a" anchor="middle" weight={900} role="display" fontFamily={fontFamily}>
          ?
        </Txt>
      ) : null}
      {nail > 0.01 ? (
        <g>
          <circle cx={f2(nx)} cy={f2(ny)} r={f2(nr)} fill="#f4efe6" stroke="#16161a" strokeWidth={f2(6 * s)} />
          <g transform={`rotate(-35 ${f2(nx)} ${f2(ny)})`}>
            <rect x={f2(nx - nr * 0.7)} y={f2(ny - nr * 0.07)} width={f2(nr * 1.3)} height={f2(nr * 0.14)} fill="#8a8f96" />
            <path d={`M${f2(nx + nr * 0.6)},${f2(ny - nr * 0.07)} l${f2(nr * 0.2)},${f2(nr * 0.07)} l${f2(-nr * 0.2)},${f2(nr * 0.07)} Z`} fill="#8a8f96" />
            <rect x={f2(nx - nr * 0.78)} y={f2(ny - nr * 0.2)} width={f2(nr * 0.1)} height={f2(nr * 0.4)} fill="#6d7278" />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <ellipse key={`ru${i}`} cx={f2(nx - nr * 0.5 + i * nr * 0.2)} cy={f2(ny + (i % 2 ? 1 : -1) * nr * 0.03)} rx={f2(nr * (0.08 + 0.04 * (i % 3)))} ry={f2(nr * 0.09)} fill={i % 2 ? "#a4441c" : "#c4612a"} opacity={0.95} />
            ))}
          </g>
        </g>
      ) : null}
    </>
  );
};
