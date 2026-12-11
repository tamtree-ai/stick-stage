/**
 * Series 011 (Blood Falls): `glacier`. The snout of Taylor Glacier from the side, filling the box: a pale
 * sky over the brown Dry Valleys, a white ice cliff, a dark moraine, the frozen lake and gravel at the
 * front. Red brine pours from an outlet in the cliff and fans across the ice below; the stream is
 * animated from frame 0 (stripes run down it, drops splash, ripples spread), so the picture is never
 * a still. A pure function of its params (tween them), the seed and `t`.
 *
 * Story states: `rust` (the red front running down from the outlet; 0 is clear water), `cut` (the
 * glacier opens to a cross-section with the `channel` glowing inside the ice and the brine `lake`
 * under it, `salt` sparkles, `iron` dots, `freeze` crystals that never last), `radar` (a sled and its
 * pulses), `algae` (the 1911 guess under a magnifier), `sledge` + `sepia` (1911), `thermo`, `drop`,
 * `ask`, `nail`.
 */
import React from "react";
import { clamp, f2 } from "../../lib/math";
import { rand } from "../../lib/seed";
import type { GlacierP } from "../paramsGlacier";
import { channelAt, FALLS_FOOT, GL, LAKE, OUTLET } from "../glacierGeom";
import { mix } from "../playaGeom";
import { Txt, type DrawProps } from "./common";

const ease = (x: number) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
const RED = "#b3261e";
const RED_HI = "#e0562b";
const CLEAR = "#8fd3ee";
const sepiaMatrix = (k: number) => {
  const S = [0.393, 0.769, 0.189, 0.349, 0.686, 0.168, 0.272, 0.534, 0.131];
  const I = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const m = S.map((v, i) => I[i]! + (v - I[i]!) * k);
  return `${m[0]} ${m[1]} ${m[2]} 0 0 ${m[3]} ${m[4]} ${m[5]} 0 0 ${m[6]} ${m[7]} ${m[8]} 0 0 0 0 0 1 0`;
};

export const Glacier: React.FC<DrawProps<GlacierP>> = ({ p, w, h, t, unit, reveal, fontFamily }) => {
  const s = unit * 3;
  const id = `glacier-${p.seed}`;
  const X = (fx: number) => fx * w;
  const Y = (fy: number) => fy * h;
  const cut = ease(p.cut);
  const wave = (key: string, y0: number, amp: number, n: number, x0 = 0, x1 = 1) => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= n; i++) {
      const fx = x0 + ((x1 - x0) * i) / n;
      pts.push([X(fx), Y(y0 + amp * (rand(p.seed, `${key}${i}`) - 0.5) * 2)]);
    }
    return pts;
  };
  const poly = (pts: [number, number][]) => pts.map(([x, y]) => `${f2(x)},${f2(y)}`).join(" ");

  // Back: mountains of the Dry Valleys, the glacier's top surface, then the cliff face.
  const ridgeFar = [[0, Y(GL.top + 0.01)] as [number, number], ...wave("rf", 0.115, 0.02, 10), [w, Y(GL.top + 0.01)] as [number, number]];
  const ridgeNear = [[0, Y(GL.top + 0.01)] as [number, number], ...wave("rn", 0.14, 0.012, 16), [w, Y(GL.top + 0.01)] as [number, number]];
  const topEdge = wave("te", GL.top, 0.004, 24);
  const lipEdge = wave("le", GL.lip, 0.006, 30);
  const footEdge = wave("fe", GL.foot, 0.008, 30);
  const morEdge = wave("me", GL.moraine, 0.006, 20);
  const surface = [...topEdge, ...[...lipEdge].reverse()];
  const face = [...lipEdge, ...[...footEdge].reverse()];
  const moraine = [...footEdge, ...[...morEdge].reverse()];

  const streaks: React.ReactNode[] = [];
  for (let i = 0; i < 46; i++) {
    const fx = rand(p.seed, `sx${i}`);
    const y0 = GL.lip + 0.01 + rand(p.seed, `sy${i}`) * 0.06;
    const y1 = GL.foot - rand(p.seed, `sl${i}`) * 0.08;
    streaks.push(<line key={`sk${i}`} x1={f2(X(fx))} y1={f2(Y(y0))} x2={f2(X(fx + (rand(p.seed, `sd${i}`) - 0.5) * 0.02))} y2={f2(Y(y1))} stroke={i % 7 === 0 ? "#8fb1c7" : "#c3d3df"} strokeWidth={f2((1 + rand(p.seed, `sw${i}`) * 2.2) * s)} opacity={0.75} />);
  }
  // Old iron stains on the face beside the outlet (as in the photographs).
  const stains: React.ReactNode[] = [];
  for (let i = 0; i < 9; i++) {
    const fx = OUTLET.x + 0.07 + rand(p.seed, `ox${i}`) * 0.16;
    stains.push(<path key={`os${i}`} d={`M${f2(X(fx))},${f2(Y(OUTLET.y + 0.01 + rand(p.seed, `oy${i}`) * 0.05))} q${f2(X(0.01))},${f2(Y(0.05))} ${f2(X(0.004))},${f2(Y(0.1 + rand(p.seed, `ol${i}`) * 0.04))}`} stroke="#a2552f" strokeWidth={f2((2 + rand(p.seed, `ow${i}`) * 4) * s)} fill="none" opacity={0.45 * p.rust} />);
  }
  const bands = [0.27, 0.33, 0.41, 0.46].map((fy, i) => (
    <polyline key={`bd${i}`} points={poly(wave(`bd${i}`, fy, 0.006, 18))} fill="none" stroke="#b7c9d6" strokeWidth={f2(2 * s)} opacity={0.6} />
  ));

  // The stream: outlet to the foot, coloured front by front (clear above the rust front... red below it).
  const flow = clamp(p.flow, 0, 1);
  const yEnd = OUTLET.y + (GL.foot - OUTLET.y) * flow;
  const n = 26;
  const segs: React.ReactNode[] = [];
  const halfW = (u: number) => 0.028 + 0.03 * u;
  const colAt = (u: number) => mix(CLEAR, RED, clamp((p.rust * 1.08 - u) / 0.08 + 0.5, 0, 1));
  for (let i = 0; i < n && flow > 0.01; i++) {
    const u0 = i / n;
    const u1 = (i + 1) / n;
    const ya = OUTLET.y + (yEnd - OUTLET.y) * u0;
    const yb = OUTLET.y + (yEnd - OUTLET.y) * u1 + 0.001;
    const cx = (u: number) => OUTLET.x + (FALLS_FOOT.x - OUTLET.x) * u + Math.sin(u * 6 + t * 2) * 0.003;
    segs.push(
      <polygon key={`sg${i}`} points={`${f2(X(cx(u0) - halfW(u0)))},${f2(Y(ya))} ${f2(X(cx(u0) + halfW(u0)))},${f2(Y(ya))} ${f2(X(cx(u1) + halfW(u1)))},${f2(Y(yb))} ${f2(X(cx(u1) - halfW(u1)))},${f2(Y(yb))}`} fill={colAt(u0)} />,
    );
  }
  const lanes: React.ReactNode[] = [];
  for (let i = 0; i < 7 && flow > 0.01; i++) {
    const k = (i + 0.5) / 7 - 0.5;
    const d = `M${f2(X(OUTLET.x + k * 0.05))},${f2(Y(OUTLET.y))} L${f2(X(FALLS_FOOT.x + k * 0.1))},${f2(Y(yEnd))}`;
    const dash = (30 + rand(p.seed, `ln${i}`) * 40) * s;
    lanes.push(<path key={`ln${i}`} d={d} stroke="#ffffff" strokeWidth={f2((2.5 + (i % 3)) * s)} strokeDasharray={`${f2(dash)} ${f2(dash * 0.8)}`} strokeDashoffset={f2(-t * 260 * s - i * 37 * s)} opacity={0.4} strokeLinecap="round" fill="none" />);
  }
  const footCol = colAt(1);
  const splash: React.ReactNode[] = [];
  for (let i = 0; i < 16 && flow > 0.5; i++) {
    const ph = (t * 1.6 + rand(p.seed, `sp${i}`)) % 1;
    const dir = rand(p.seed, `spd${i}`) * 2 - 1;
    const x = X(FALLS_FOOT.x + dir * 0.09 * ph);
    const y = Y(GL.foot) - Math.sin(Math.PI * ph) * Y(0.025) * (0.5 + rand(p.seed, `sph${i}`));
    splash.push(<circle key={`sp${i}`} cx={f2(x)} cy={f2(y)} r={f2((3 + rand(p.seed, `spr${i}`) * 4) * s)} fill={footCol} opacity={1 - ph * 0.6} />);
  }

  // The stain fanning across the moraine and the lake ice, with ripples running out from the foot.
  const st = clamp(p.stain, 0, 1) * (1 - cut);
  const fan = (k: number) => {
    const spread = 0.05 + 0.3 * k;
    const reach = GL.foot + (GL.ground - 0.01 - GL.foot) * Math.min(1, 0.4 + 0.6 * k);
    const pts: [number, number][] = [[X(FALLS_FOOT.x - 0.05), Y(GL.foot - 0.004)], [X(FALLS_FOOT.x + 0.05), Y(GL.foot - 0.004)]];
    for (let i = 0; i <= 12; i++) {
      const a = i / 12;
      const fx = FALLS_FOOT.x + spread * (1.15 - a * 2.1) + (rand(p.seed, `fn${i}`) - 0.5) * 0.03;
      pts.push([X(fx), Y(reach - Math.sin(Math.PI * a) * 0.004 + (rand(p.seed, `fy${i}`) - 0.5) * 0.012)]);
    }
    return pts;
  };
  const stainCol = mix(CLEAR, RED, p.rust);
  const ripples: React.ReactNode[] = [];
  for (let i = 0; i < 4 && st > 0.05; i++) {
    const ph = (t * 0.55 + i / 4) % 1;
    ripples.push(<ellipse key={`rp${i}`} cx={f2(X(FALLS_FOOT.x))} cy={f2(Y(GL.moraine - 0.005))} rx={f2(X(0.05 + 0.3 * ph * st))} ry={f2(Y(0.008 + 0.035 * ph * st))} fill="none" stroke={RED_HI} strokeWidth={f2(3 * s)} opacity={(1 - ph) * 0.7 * st * p.rust} />);
  }

  // Cross-section (revealed by a wipe from the left).
  const chan = clamp(p.channel, 0, 1);
  const chanPts: string[] = [];
  for (let i = 0; i <= 40; i++) {
    const q = channelAt(i / 40);
    chanPts.push(`${f2(X(q.x))},${f2(Y(q.y))}`);
  }
  const chanD = `M${chanPts.join(" L")}`;
  const brine = mix("#2d7fa3", "#1c4f6c", 0.4);
  const lakeOn = clamp(p.lake, 0, 1);
  const inLake = (i: number, key: string) => {
    const a = rand(p.seed, `${key}a${i}`) * Math.PI * 2;
    const r = Math.sqrt(rand(p.seed, `${key}r${i}`)) * 0.85;
    return { x: X(LAKE.cx + Math.cos(a) * LAKE.rx * r), y: Y(LAKE.cy + Math.sin(a) * LAKE.ry * r) };
  };
  const sparkles: React.ReactNode[] = [];
  for (let i = 0; i < 34 && p.salt > 0; i++) {
    const q = i < 26 ? inLake(i, "sl") : (() => { const c = channelAt(rand(p.seed, `sc${i}`)); return { x: X(c.x), y: Y(c.y) }; })();
    const tw = 0.5 + 0.5 * Math.sin(t * 4 + i * 1.7);
    const L = (7 + 6 * tw) * s;
    sparkles.push(<path key={`sa${i}`} d={`M${f2(q.x - L)},${f2(q.y)} L${f2(q.x + L)},${f2(q.y)} M${f2(q.x)},${f2(q.y - L)} L${f2(q.x)},${f2(q.y + L)}`} stroke="#ffffff" strokeWidth={f2(2.2 * s)} opacity={p.salt * (0.35 + 0.65 * tw)} strokeLinecap="round" />);
  }
  const ironDots: React.ReactNode[] = [];
  for (let i = 0; i < 46 && p.iron > 0; i++) {
    const q = i < 36 ? inLake(i, "fe") : (() => { const c = channelAt((rand(p.seed, `fc${i}`) + t * 0.12) % 1); return { x: X(c.x), y: Y(c.y) }; })();
    const k = clamp(p.iron * 46 - i, 0, 1);
    ironDots.push(<circle key={`fe${i}`} cx={f2(q.x + Math.sin(t * 1.3 + i) * 5 * s)} cy={f2(q.y + Math.cos(t * 1.1 + i) * 3 * s)} r={f2(7 * s * k)} fill="#9aa0a6" stroke="#3b3f44" strokeWidth={f2(1.6 * s)} />);
  }
  const flakes: React.ReactNode[] = [];
  const fz = Math.sin(Math.PI * clamp(p.freeze, 0, 1));
  for (let i = 0; i < 9 && fz > 0.01; i++) {
    const q = inLake(i, "fz");
    const R = (14 + 10 * rand(p.seed, `fzr${i}`)) * s * fz;
    const arms = [0, 1, 2].map((k) => {
      const a = (Math.PI / 3) * k + t * 0.6;
      return `M${f2(q.x - Math.cos(a) * R)},${f2(q.y - Math.sin(a) * R)} L${f2(q.x + Math.cos(a) * R)},${f2(q.y + Math.sin(a) * R)}`;
    });
    flakes.push(<path key={`fz${i}`} d={arms.join(" ")} stroke="#eaf8ff" strokeWidth={f2(3 * s)} strokeLinecap="round" opacity={0.9} />);
  }
  const chanDots: React.ReactNode[] = [];
  for (let i = 0; i < 12 && chan > 0.05; i++) {
    const u = (rand(p.seed, `cd${i}`) + t * 0.3) % 1;
    if (u > chan) continue;
    const q = channelAt(u);
    chanDots.push(<circle key={`cd${i}`} cx={f2(X(q.x))} cy={f2(Y(q.y))} r={f2(4.5 * s)} fill="#ffffff" opacity={0.85} />);
  }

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

  // The 1911 sledge on the lake ice.
  const sl = clamp(p.sledge, 0, 1);
  const sledX = X(0.84);
  const sledY = Y(GL.ground - 0.012);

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
    <g opacity={clamp(reveal * 2, 0, 1)}>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4f8fcf" />
          <stop offset="1" stopColor="#cfe5f3" />
        </linearGradient>
        <linearGradient id={`${id}-face`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f7fbfd" />
          <stop offset="1" stopColor="#d5e2ec" />
        </linearGradient>
        <linearGradient id={`${id}-ground`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5b4b3f" />
          <stop offset="1" stopColor="#2e2621" />
        </linearGradient>
        <linearGradient id={`${id}-inside`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d6ecf7" />
          <stop offset="1" stopColor="#8fbedb" />
        </linearGradient>
        <linearGradient id={`${id}-rock`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a3d35" />
          <stop offset="1" stopColor="#221c18" />
        </linearGradient>
        <clipPath id={`${id}-cut`}>
          <rect x={0} y={0} width={f2(cut * w * 1.02)} height={f2(h)} />
        </clipPath>
        <clipPath id={`${id}-lens`}>
          <circle cx={f2(lens.x)} cy={f2(lens.y)} r={f2(Math.max(0, lens.r))} />
        </clipPath>
        {p.sepia > 0 ? (
          <filter id={`${id}-sepia`}>
            <feColorMatrix type="matrix" values={sepiaMatrix(p.sepia)} />
          </filter>
        ) : null}
      </defs>
      <g filter={p.sepia > 0 ? `url(#${id}-sepia)` : undefined}>
        <rect x={0} y={0} width={f2(w)} height={f2(Y(GL.top + 0.02))} fill={`url(#${id}-sky)`} />
        <polygon points={poly(ridgeFar)} fill="#a08070" />
        <polygon points={poly(ridgeNear)} fill="#6e5246" />
        <polygon points={poly(surface)} fill="#eaf2f7" />
        {[0.18, 0.195, 0.205].map((fy, i) => (
          <polyline key={`cv${i}`} points={poly(wave(`cv${i}`, fy, 0.003, 14))} fill="none" stroke="#a9bfcf" strokeWidth={f2(1.6 * s)} opacity={0.8} />
        ))}
        <polygon points={poly(face)} fill={`url(#${id}-face)`} />
        {streaks}
        {bands}
        {stains}
        <polygon points={poly(moraine)} fill="#463a32" />
        {[...Array(26)].map((_, i) => (
          <ellipse key={`mr${i}`} cx={f2(X(rand(p.seed, `mx${i}`)))} cy={f2(Y(GL.foot + 0.012 + rand(p.seed, `my${i}`) * 0.07))} rx={f2((5 + rand(p.seed, `ms${i}`) * 10) * s)} ry={f2((3 + rand(p.seed, `ms${i}`) * 5) * s)} fill="#6b5b4f" />
        ))}
        <rect x={0} y={f2(Y(GL.moraine - 0.004))} width={f2(w)} height={f2(Y(GL.ground - GL.moraine + 0.006))} fill="#7f96a6" />
        {[...Array(8)].map((_, i) => (
          <line key={`li${i}`} x1={f2(X(rand(p.seed, `lx${i}`)))} y1={f2(Y(GL.moraine + 0.01 + rand(p.seed, `ly${i}`) * 0.045))} x2={f2(X(rand(p.seed, `lx${i}`) + 0.08))} y2={f2(Y(GL.moraine + 0.015 + rand(p.seed, `ly${i}`) * 0.045))} stroke="#5f7686" strokeWidth={f2(1.6 * s)} />
        ))}
        <rect x={0} y={f2(Y(GL.ground))} width={f2(w)} height={f2(h - Y(GL.ground))} fill={`url(#${id}-ground)`} />
        {[...Array(40)].map((_, i) => (
          <ellipse key={`gv${i}`} cx={f2(X(rand(p.seed, `gx${i}`)))} cy={f2(Y(GL.ground + 0.01 + rand(p.seed, `gy${i}`) * 0.33))} rx={f2((4 + rand(p.seed, `gs${i}`) * 9) * s)} ry={f2((2 + rand(p.seed, `gs${i}`) * 4) * s)} fill="#6f5d50" opacity={0.7} />
        ))}
        {st > 0.01 ? (
          <g>
            <polygon points={poly(fan(st))} fill={stainCol} opacity={0.88} />
            {[0, 1, 2, 3, 4].map((i) => (
              <path key={`rv${i}`} d={`M${f2(X(FALLS_FOOT.x + (i - 2) * 0.01))},${f2(Y(GL.foot))} q${f2(X((i - 2) * 0.05 * st))},${f2(Y(0.05))} ${f2(X((i - 2) * 0.12 * st))},${f2(Y((GL.ground - GL.foot - 0.02) * (0.5 + 0.5 * st)))}`} stroke={mix(stainCol, "#5e0f0b", 0.45)} strokeWidth={f2(3 * s)} fill="none" opacity={0.6} />
            ))}
            {ripples}
          </g>
        ) : null}
        {cut > 0.001 ? (
          <g clipPath={`url(#${id}-cut)`}>
            <polygon points={poly(face)} fill={`url(#${id}-inside)`} />
            {[0.26, 0.31, 0.37, 0.43, 0.48].map((fy, i) => (
              <polyline key={`il${i}`} points={poly(wave(`il${i}`, fy, 0.008, 16))} fill="none" stroke="#7aa9c8" strokeWidth={f2(2.4 * s)} opacity={0.7} />
            ))}
            <rect x={0} y={f2(Y(GL.foot))} width={f2(w)} height={f2(h - Y(GL.foot))} fill={`url(#${id}-rock)`} />
            {[0.66, 0.74, 0.83, 0.92].map((fy, i) => (
              <polyline key={`rl${i}`} points={poly(wave(`rl${i}`, fy, 0.01, 12))} fill="none" stroke="#5c4c41" strokeWidth={f2(3 * s)} opacity={0.8} />
            ))}
            <polyline points={poly(footEdge)} fill="none" stroke="#16161a" strokeWidth={f2(3 * s)} />
            {lakeOn > 0 ? (
              <g opacity={lakeOn}>
                <ellipse cx={f2(X(LAKE.cx))} cy={f2(Y(LAKE.cy))} rx={f2(X(LAKE.rx) * (0.6 + 0.4 * lakeOn))} ry={f2(Y(LAKE.ry))} fill={brine} stroke="#0c2433" strokeWidth={f2(3 * s)} />
                {[0, 1, 2].map((i) => (
                  <line key={`lw${i}`} x1={f2(X(LAKE.cx - LAKE.rx * 0.6))} y1={f2(Y(LAKE.cy - LAKE.ry * 0.4 + i * LAKE.ry * 0.4) + Math.sin(t * 1.6 + i) * 3 * s)} x2={f2(X(LAKE.cx + LAKE.rx * 0.6))} y2={f2(Y(LAKE.cy - LAKE.ry * 0.4 + i * LAKE.ry * 0.4) + Math.sin(t * 1.6 + i + 1) * 3 * s)} stroke="#9fe0f5" strokeWidth={f2(1.8 * s)} opacity={0.4} />
                ))}
              </g>
            ) : null}
            {chan > 0 ? (
              <g>
                <path d={chanD} pathLength={1} strokeDasharray={`${f2(chan)} 1`} stroke="#7fe3ff" strokeWidth={f2(X(0.05))} opacity={0.25} fill="none" strokeLinecap="round" />
                <path d={chanD} pathLength={1} strokeDasharray={`${f2(chan)} 1`} stroke="#4cc9f0" strokeWidth={f2(X(0.024))} fill="none" strokeLinecap="round" />
                <path d={chanD} pathLength={1} strokeDasharray={`${f2(chan)} 1`} stroke="#e6fbff" strokeWidth={f2(X(0.008))} fill="none" strokeLinecap="round" />
                {chanDots}
              </g>
            ) : null}
            {ironDots}
            {sparkles}
            {flakes}
          </g>
        ) : null}
        {segs}
        {lanes}
        {splash}
        <path d={`M${f2(X(OUTLET.x - 0.035))},${f2(Y(OUTLET.y - 0.004))} L${f2(X(OUTLET.x))},${f2(Y(OUTLET.y - 0.03))} L${f2(X(OUTLET.x + 0.035))},${f2(Y(OUTLET.y - 0.004))} Z`} fill="#6f8ea3" opacity={0.85} />
        {radarOut}
        {sl > 0 ? (
          <g opacity={sl}>
            <path d={`M${f2(sledX - X(0.08))},${f2(sledY)} L${f2(sledX + X(0.07))},${f2(sledY)} q${f2(X(0.02))},0 ${f2(X(0.025))},${f2(-Y(0.01))}`} stroke="#3a2a1c" strokeWidth={f2(4 * s)} fill="none" strokeLinecap="round" />
            <rect x={f2(sledX - X(0.07))} y={f2(sledY - Y(0.03))} width={f2(X(0.13))} height={f2(Y(0.024))} rx={f2(3 * s)} fill="#8c6a48" stroke="#3a2a1c" strokeWidth={f2(2 * s)} />
            <line x1={f2(sledX + X(0.05))} y1={f2(sledY - Y(0.03))} x2={f2(sledX + X(0.05))} y2={f2(sledY - Y(0.1))} stroke="#3a2a1c" strokeWidth={f2(3 * s)} />
            <path d={`M${f2(sledX + X(0.05))},${f2(sledY - Y(0.1))} l${f2(X(0.06))},${f2(Y(0.012) + Math.sin(t * 5) * 3 * s)} l${f2(-X(0.06))},${f2(Y(0.014))} Z`} fill="#c8102e" />
          </g>
        ) : null}
      </g>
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
    </g>
  );
};
