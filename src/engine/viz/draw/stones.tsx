/**
 * Series 010 (sailing stones): `playa`. Racetrack Playa in perspective, a pure function of its params
 * (tween them), the seed and `t`. A day (or night) sky over brown ridges; a pale, mud-cracked lake bed
 * running to the horizon; rocks, each at the end of its own long trail. The story's states layer on
 * top: a shallow pond, windowpane ice spreading over it, cracks breaking it into panels, the wind
 * driving the panels and the panels shoving the rocks on (their trails draw behind them), GPS pins,
 * and the water drying away to leave only the tracks.
 */
import React from "react";
import { clamp, f2 } from "../../lib/math";
import { rand } from "../../lib/seed";
import type { PlayaP } from "../paramsStones";
import { along, ease, K, mix, PLAYA_HORIZON, playaRocks, project, scaleAt, yAt, type Proj } from "../playaGeom";
import type { DrawProps } from "./common";

export const Playa: React.FC<DrawProps<PlayaP>> = ({ p, w, h, t, unit, reveal }) => {
  const s = unit * 3;
  const P: Proj = { w, h, H0: h * PLAYA_HORIZON };
  const H0 = P.H0;
  const night = clamp(p.night, 0, 1);
  const wet = clamp(p.pond, 0, 1) * (1 - clamp(p.dry, 0, 1));
  const iceK = clamp(p.ice, 0, 1) * (1 - clamp(p.dry, 0, 1));
  const crackK = clamp(p.crack, 0, 1) * (1 - clamp(p.dry, 0, 1));
  const id = `playa-${p.seed}`;

  const skyTop = mix("#3f86d6", "#070b22", night);
  const skyLow = mix("#c4e2f4", "#2b2a52", night);
  const ground = mix("#ead9bb", "#3f4159", night);
  const groundFar = mix("#dccaa8", "#35374d", night);
  const crackCol = mix("#b39a72", "#2a2c40", night);
  const ridgeFar = mix("#b29684", "#262842", night);
  const ridgeNear = mix("#7a5e51", "#1a1b30", night);

  // Sky: stars and moon at night, the sun on its arc by day (behind the ridges when low).
  const stars: React.ReactNode[] = [];
  if (night > 0.05)
    for (let i = 0; i < 70; i++) {
      const tw = 0.6 + 0.4 * Math.sin(t * 2 + i);
      stars.push(<circle key={`st${i}`} cx={f2(rand(p.seed, `sx${i}`) * w)} cy={f2(rand(p.seed, `sy${i}`) * H0 * 0.85)} r={f2((0.8 + rand(p.seed, `sr${i}`) * 1.6) * s * 0.6)} fill="#ffffff" opacity={night * tw} />);
    }
  const sunX = w * (0.08 + 0.84 * p.sun);
  const sunY = H0 - Math.sin(Math.PI * clamp(p.sun, 0, 1)) * h * 0.27 + h * 0.03;

  const ridge = (key: string, base: number, amp: number, n: number, fill: string) => {
    const pts: string[] = [`0,${f2(H0 + 2)}`];
    for (let i = 0; i <= n; i++) {
      const x = (w * i) / n;
      const y = H0 - h * (base + amp * (0.35 + 0.65 * rand(p.seed, `${key}${i}`)) * (0.6 + 0.4 * Math.sin(i * 0.9 + base * 40)));
      pts.push(`${f2(x)},${f2(y)}`);
    }
    pts.push(`${f2(w)},${f2(H0 + 2)}`);
    return <polygon key={key} points={pts.join(" ")} fill={fill} />;
  };

  // Mud cracks: a jittered net on the ground plane, thinning with distance.
  const crackLines: string[] = [];
  const cell = 0.34;
  const zStep = cell / K;
  const node = (j: number, k: number) => {
    const X = j * cell + (rand(p.seed, `cj${j}_${k}`) - 0.5) * cell * 0.55 + (k % 2) * cell * 0.5;
    const z = k * zStep + (rand(p.seed, `ck${j}_${k}`) - 0.5) * zStep * 0.5;
    return project(P, X, Math.max(0, z));
  };
  for (let k = 0; k * zStep < 0.55; k++) {
    const span = Math.ceil(1.15 / scaleAt(k * zStep) / cell) + 1;
    for (let j = -span; j <= span; j++) {
      const a = node(j, k);
      const b = node(j + 1, k);
      const c = node(j, k + 1);
      crackLines.push(`M${f2(a.x)},${f2(a.y)}L${f2(b.x)},${f2(b.y)}`);
      if (rand(p.seed, `cv${j}_${k}`) < 0.8) crackLines.push(`M${f2(a.x)},${f2(a.y)}L${f2(c.x)},${f2(c.y)}`);
    }
  }

  // Rocks and their trails (far first).
  const rocks = playaRocks(p, w, h).sort((a, b) => b.z1 - a.z1);
  const m = clamp(p.move + p.drift * p.push, 0, 1);
  const trailCol = mix("#cdb48d", "#2c2e43", night);
  const trailEdge = mix("#f7eedc", "#55587a", night);
  const trailsOut: React.ReactNode[] = [];
  const rocksOut: React.ReactNode[] = [];
  const pinsOut: React.ReactNode[] = [];
  const pinRocks = rocks.filter((r) => r.i > 0).sort((a, b) => a.i - b.i).slice(0, 7);
  for (const r of rocks) {
    const n = 28;
    const left: string[] = [];
    const right: string[] = [];
    const mid: string[] = [];
    for (let i = 0; i <= n; i++) {
      const q = along(r, (m * i) / n);
      const pt = project(P, q.X, q.z);
      const nx = along(r, Math.min(1, (m * (i + 1)) / n + 0.001));
      const pn = project(P, nx.X, nx.z);
      let dx = pn.x - pt.x;
      let dy = pn.y - pt.y;
      const len = Math.hypot(dx, dy) || 1;
      dx /= len;
      dy /= len;
      const hw = r.r * w * 0.5 * pt.sc * 0.5;
      left.push(`${f2(pt.x - dy * hw)},${f2(pt.y + dx * hw)}`);
      right.unshift(`${f2(pt.x + dy * hw)},${f2(pt.y - dx * hw)}`);
      mid.push(`${f2(pt.x)},${f2(pt.y)}`);
    }
    if (p.trails > 0 && m > 0.01)
      trailsOut.push(
        <g key={`tr${r.i}`} opacity={p.trails}>
          <polygon points={[...left, ...right].join(" ")} fill={trailCol} />
          <polyline points={left.join(" ")} fill="none" stroke={trailEdge} strokeWidth={f2(1.4 * s)} />
          <polyline points={right.join(" ")} fill="none" stroke={trailEdge} strokeWidth={f2(1.4 * s)} />
        </g>,
      );
    const at = along(r, m);
    const c = project(P, at.X, at.z);
    const R = r.r * w * 0.5 * c.sc;
    const pts: string[] = [];
    const hi: string[] = [];
    for (let k = 0; k < 10; k++) {
      const a = (Math.PI * 2 * k) / 10;
      const rr = R * (0.78 + 0.32 * rand(p.seed, `rk${r.i}_${k}`));
      const px = c.x + Math.cos(a) * rr;
      const py = c.y - R * 0.32 + Math.sin(a) * rr * 0.62;
      pts.push(`${f2(px)},${f2(py)}`);
      if (a > Math.PI * 1.05 && a < Math.PI * 1.75) hi.push(`${f2(px)},${f2(py)}`);
    }
    hi.push(`${f2(c.x + R * 0.1)},${f2(c.y - R * 0.38)}`, `${f2(c.x - R * 0.45)},${f2(c.y - R * 0.3)}`);
    rocksOut.push(
      <g key={`rk${r.i}`}>
        <ellipse cx={f2(c.x + R * 0.12)} cy={f2(c.y + R * 0.08)} rx={f2(R * 1.05)} ry={f2(R * 0.28)} fill="#000000" opacity={0.22} />
        <polygon points={pts.join(" ")} fill={mix("#5d544d", "#1d1d2a", night)} stroke={mix("#2e2824", "#0c0c14", night)} strokeWidth={f2(Math.max(1, R * 0.05))} strokeLinejoin="round" />
        <polygon points={hi.join(" ")} fill={mix("#8a7e72", "#33354a", night)} opacity={0.9} />
      </g>,
    );
    const pk = pinRocks.indexOf(r);
    if (pk >= 0 && p.gps > 0) {
      const local = clamp(p.gps * pinRocks.length - pk, 0, 1);
      if (local > 0) {
        const drop = (1 - ease(local)) * h * 0.25;
        const top = c.y - R * 1.05 - drop;
        const ph = Math.max(R * 0.9, 26 * s * c.sc * 2.2);
        const ring = (t * 0.9 + pk * 0.27) % 1;
        pinsOut.push(
          <g key={`pin${r.i}`} opacity={clamp(local * 3, 0, 1)}>
            {local >= 1 ? <circle cx={f2(c.x)} cy={f2(c.y - R * 0.3)} r={f2(R * (0.6 + ring * 1.6))} fill="none" stroke="#ff4d4d" strokeWidth={f2(2 * s * c.sc * 2)} opacity={1 - ring} /> : null}
            <path d={`M${f2(c.x)},${f2(top)} l${f2(-ph * 0.36)},${f2(-ph * 0.62)} a${f2(ph * 0.42)},${f2(ph * 0.42)} 0 1 1 ${f2(ph * 0.72)},0 Z`} fill="#ff4d4d" stroke="#7a1010" strokeWidth={f2(1.2 * s)} />
            <circle cx={f2(c.x)} cy={f2(top - ph * 0.86)} r={f2(ph * 0.15)} fill="#ffffff" />
          </g>,
        );
      }
    }
  }

  // Pond, ice and cracks: from the near edge back to the pond's far shore.
  const zShore = 0.12 + 0.75 * wet;
  const yShore = yAt(P, zShore);
  const drift = ease(p.drift) * p.push;
  const iceDx = drift * w * 0.16;
  const iceDy = drift * h * 0.07;
  const iceCracks: string[] = [];
  for (let i = 0; i < 9; i++) {
    const z = 0.02 + (i / 9) * zShore * 0.95;
    let X = -1.3 / scaleAt(z);
    let d = "";
    const p0 = project(P, X, z);
    d += `M${f2(p0.x)},${f2(p0.y)}`;
    let zz = z;
    for (let k = 0; k < 14; k++) {
      X += (2.6 / scaleAt(z)) / 14;
      zz = clamp(zz + (rand(p.seed, `ic${i}_${k}`) - 0.5) * zStep * 2.2, 0, zShore);
      const q = project(P, X, zz);
      d += `L${f2(q.x)},${f2(q.y)}`;
    }
    iceCracks.push(d);
    // A few cross cracks so the sheet breaks into panels.
    for (let k = 0; k < 5; k++) {
      const Xc = (rand(p.seed, `cx${i}_${k}`) * 2 - 1) * 1.1 / scaleAt(z);
      const a = project(P, Xc, z);
      const b = project(P, Xc + 0.2, Math.min(zShore, z + zShore / 9));
      iceCracks.push(`M${f2(a.x)},${f2(a.y)}L${f2(b.x)},${f2(b.y)}`);
    }
  }
  const crystals: React.ReactNode[] = [];
  if (iceK > 0)
    for (let i = 0; i < 26; i++) {
      const x = rand(p.seed, `fx${i}`) * w;
      const y = yShore + rand(p.seed, `fy${i}`) * (h - yShore);
      const L = (20 + rand(p.seed, `fl${i}`) * 50) * s * ((y - H0) / (h - H0));
      const a = rand(p.seed, `fa${i}`) * Math.PI;
      crystals.push(<path key={`cr${i}`} d={`M${f2(x - Math.cos(a) * L)},${f2(y - Math.sin(a) * L * 0.4)} L${f2(x + Math.cos(a) * L)},${f2(y + Math.sin(a) * L * 0.4)} M${f2(x)},${f2(y)} l${f2(Math.cos(a + 1) * L * 0.5)},${f2(Math.sin(a + 1) * L * 0.2)}`} stroke="#ffffff" strokeWidth={f2(1.2 * s)} opacity={0.7} fill="none" />);
    }

  // Wind streaks, running the way the rocks travel.
  const windOut: React.ReactNode[] = [];
  if (p.wind > 0) {
    const n = Math.round(4 + p.wind * 30);
    for (let i = 0; i < n; i++) {
      const speed = 0.35 + p.wind * 1.6;
      const k = (rand(p.seed, `wk${i}`) + t * speed) % 1;
      const y = h * (0.12 + rand(p.seed, `wy${i}`) * 0.8) + k * h * 0.06;
      const x = -0.2 * w + k * w * 1.4;
      const L = (40 + p.wind * 160) * s * (0.6 + rand(p.seed, `wl${i}`) * 0.8);
      windOut.push(<line key={`w${i}`} x1={f2(x - L)} y1={f2(y - L * 0.25)} x2={f2(x)} y2={f2(y)} stroke="#ffffff" strokeWidth={f2((1.5 + p.wind * 2.5) * s)} strokeLinecap="round" opacity={0.55 * Math.sin(Math.PI * k)} />);
    }
  }

  return (
    <g opacity={clamp(reveal * 2, 0, 1)}>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={skyTop} />
          <stop offset="1" stopColor={skyLow} />
        </linearGradient>
        <linearGradient id={`${id}-ground`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={groundFar} />
          <stop offset="1" stopColor={ground} />
        </linearGradient>
        <linearGradient id={`${id}-water`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mix("#a9c8dc", "#6a86b8", night)} />
          <stop offset="1" stopColor={mix("#6f9bb8", "#3e5482", night)} />
        </linearGradient>
        <clipPath id={`${id}-icefront`}>
          <rect x={0} y={0} width={f2(iceK * w * 1.25)} height={f2(h)} />
        </clipPath>
      </defs>
      <rect x={0} y={0} width={f2(w)} height={f2(H0 + 2)} fill={`url(#${id}-sky)`} />
      {stars}
      {night > 0.05 ? <circle cx={f2(w * 0.78)} cy={f2(h * 0.12)} r={f2(w * 0.055)} fill="#f3ead2" opacity={night} /> : null}
      {night < 0.95 ? (
        <g opacity={1 - night}>
          <circle cx={f2(sunX)} cy={f2(sunY)} r={f2(w * 0.13)} fill="#fff2c4" opacity={0.25} />
          <circle cx={f2(sunX)} cy={f2(sunY)} r={f2(w * 0.06)} fill="#fff0b8" />
        </g>
      ) : null}
      {ridge("rf", 0.05, 0.09, 14, ridgeFar)}
      {ridge("rn", 0.012, 0.05, 22, ridgeNear)}
      <rect x={0} y={f2(H0)} width={f2(w)} height={f2(h - H0)} fill={`url(#${id}-ground)`} />
      <path d={crackLines.join("")} stroke={crackCol} strokeWidth={f2(1.5 * s)} fill="none" opacity={0.75} strokeLinejoin="round" />
      {trailsOut}
      {wet > 0 ? (
        <g opacity={(0.62 + 0.18 * night) * wet}>
          <rect x={0} y={f2(yShore)} width={f2(w)} height={f2(h - yShore)} fill={`url(#${id}-water)`} />
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const y = yShore + (h - yShore) * ((i + 0.5) / 6) + Math.sin(t * 1.5 + i) * 4 * s;
            return <line key={`sh${i}`} x1={f2(w * 0.1)} y1={f2(y)} x2={f2(w * 0.9)} y2={f2(y)} stroke="#ffffff" strokeWidth={f2(1.2 * s)} opacity={0.3} />;
          })}
        </g>
      ) : null}
      {iceK > 0 ? (
        <g clipPath={`url(#${id}-icefront)`}>
          <g transform={`translate(${f2(iceDx)} ${f2(iceDy)})`}>
            <rect x={f2(-w * 0.1)} y={f2(yShore)} width={f2(w * 1.2)} height={f2(h - yShore + iceDy)} fill="#eef8ff" opacity={(0.42 + 0.25 * night) * iceK} />
            <g opacity={iceK}>{crystals}</g>
            {crackK > 0 ? (
              <g>
                {iceCracks.map((d, i) => (
                  <path key={`ik${i}`} d={d} pathLength={1} strokeDasharray={`${f2(crackK)} 1`} stroke={mix("#3d6a86", "#a9b8e6", night)} strokeWidth={f2(2.4 * s)} fill="none" />
                ))}
              </g>
            ) : null}
          </g>
        </g>
      ) : null}
      {rocksOut}
      {pinsOut}
      {windOut}
    </g>
  );
};
