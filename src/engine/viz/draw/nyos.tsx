/**
 * Series 009 (Lake Nyos): `lake`. A pure function of its params (tween them), the seed and `t`.
 * `valley`: night side view. The crater lake sits high on the left, the slope falls to a village on the
 * right, and the CO2 cloud hugs the ground as it pours down. `section`: the lake cut open. Magma
 * glows below, gas seeps up and packs into the cold bottom layer, the overturn, the fountain and the
 * degassing pipe.
 */
import React from "react";
import { clamp, f2 } from "../../lib/math";
import { rand } from "../../lib/seed";
import type { LakeP } from "../paramsNyos";
import { Arrow, Txt, type DrawProps } from "./common";

const ease = (x: number) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
const smooth = (x: number) => {
  const k = clamp(x, 0, 1);
  return k * k * (3 - 2 * k);
};

const HILL = "#141c26";
const HILL_EDGE = "#2c3a4c";
const WATER = "#1f4a63";
const WATER_TOP = "#3f7f9c";
const DEEP = "#0e2633";
const ROCK = "#231a16";
const MAGMA = "#ff7a2f";
const WINDOW = "#f6c65b";
const HOUSE = "#0c1118";
const CLOUD = "#cfe3d6";
const FOAM = "#e8f6ff";
const BUBBLE = "#bfe6ff";
const GLOW = "#9fe3b0";

export const Lake: React.FC<DrawProps<LakeP> & { fs: number }> = (props) =>
  props.p.view === "section" ? <Section {...props} /> : <Valley {...props} />;

const Valley: React.FC<DrawProps<LakeP> & { fs: number }> = ({ p, w, h, t, unit, theme, fontFamily, fs, reveal }) => {
  const s = unit * 3;
  const rimL = { x: w * 0.06, y: h * 0.3 };
  const rimR = { x: w * 0.44, y: h * 0.3 };
  const lakeX = (rimL.x + rimR.x) / 2;
  const surf = h * 0.335;
  const floorY = h * 0.8;
  const slopeEnd = w * 0.74;
  // Ground height right of the crater: a smooth fall from the rim to the valley floor.
  const ground = (x: number) => (x <= rimR.x ? rimR.y : rimR.y + (floorY - rimR.y) * smooth((x - rimR.x) / (slopeEnd - rimR.x)));
  const steps = 40;
  const slope: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const x = rimR.x + ((w - rimR.x) * i) / steps;
    slope.push(`L${f2(x)},${f2(ground(x))}`);
  }
  const bowl = `Q${f2(lakeX)},${f2(h * 0.56)} ${f2(rimR.x)},${f2(rimR.y)}`;
  const hill = `M0,${f2(h * 0.27)} L${f2(rimL.x)},${f2(rimL.y)} ${bowl} ${slope.join(" ")} L${f2(w)},${f2(h)} L0,${f2(h)} Z`;
  const clip = `lake-${p.seed}`;
  // The heavy cloud: its front moves from the rim down the slope and along the floor.
  const front = rimR.x - w * 0.05 + (w * 1.1 - rimR.x) * ease(p.cloud);
  const cloud: string[] = [];
  if (p.cloud > 0) {
    const x0 = rimL.x + w * 0.04;
    const n = 48;
    const top: string[] = [];
    const bottom: string[] = [];
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((front - x0) * i) / n;
      const g = x < rimR.x ? surf : ground(x);
      const taper = clamp((front - x) / (w * 0.08), 0, 1);
      const thick = (h * 0.045 + Math.sin(x / (40 * s) + t * 1.3) * h * 0.008) * taper + h * 0.004;
      top.push(`${f2(x)},${f2(g - thick)}`);
      bottom.unshift(`${f2(x)},${f2(g + 2 * s)}`);
    }
    cloud.push(`M${top.join(" L")} L${bottom.join(" L")} Z`);
  }
  // Village: houses along the lower slope and the floor; each has a window with a seeded switch-off rank.
  const houses: React.ReactNode[] = [];
  // Bigger houses, fewer of them, spread evenly from the upper slope to the right edge so none overlap.
  const n = Math.max(5, Math.round(15 / p.houses));
  const x0 = p.houses > 1 ? 0.5 : 0.52;
  const span = p.houses > 1 ? 0.47 : 0.45;
  for (let i = 0; i < n; i++) {
    const x = w * (x0 + (span * (i + (p.houses > 1 ? 0.5 : rand(p.seed, `hx${i}`) * 0.8))) / n);
    const gy = ground(x);
    const hw = (16 + rand(p.seed, `hw${i}`) * 8) * s * p.houses;
    const hh = hw * 0.7;
    const lit = rand(p.seed, `rank${i}`) < p.lights && x > front;
    houses.push(
      <g key={`h${i}`}>
        <rect x={f2(x - hw / 2)} y={f2(gy - hh)} width={f2(hw)} height={f2(hh + 3 * s)} fill={HOUSE} stroke={HILL_EDGE} strokeWidth={f2(0.6 * s)} />
        <polygon points={`${f2(x - hw * 0.62)},${f2(gy - hh)} ${f2(x)},${f2(gy - hh * 1.75)} ${f2(x + hw * 0.62)},${f2(gy - hh)}`} fill={HOUSE} stroke={HILL_EDGE} strokeWidth={f2(0.6 * s)} />
        {lit ? (
          <>
            <circle cx={f2(x)} cy={f2(gy - hh * 0.45)} r={f2(hw * 0.55)} fill={WINDOW} opacity={0.12} />
            <rect x={f2(x - hw * 0.15)} y={f2(gy - hh * 0.65)} width={f2(hw * 0.3)} height={f2(hh * 0.38)} fill={WINDOW} />
          </>
        ) : (
          <rect x={f2(x - hw * 0.15)} y={f2(gy - hh * 0.65)} width={f2(hw * 0.3)} height={f2(hh * 0.38)} fill="#1c2430" />
        )}
      </g>,
    );
  }
  const ruler = p.ruler > 0 ? rulerOf(p, rimR.x, w * 0.96, floorY + h * 0.07, s, fs, theme, fontFamily) : null;
  return (
    <g opacity={clamp(reveal * 2, 0, 1)}>
      <defs>
        <clipPath id={clip}>
          <path d={`M${f2(rimL.x)},${f2(rimL.y)} ${bowl} Z`} />
        </clipPath>
        <radialGradient id={`moonhalo-${p.seed}`}>
          <stop offset="0" stopColor="#f3ead2" stopOpacity={0.35} />
          <stop offset="1" stopColor="#f3ead2" stopOpacity={0} />
        </radialGradient>
      </defs>
      {p.moon > 0 ? (
        <g opacity={p.moon}>
          <circle cx={f2(w * 0.8)} cy={f2(h * 0.27)} r={f2(w * 0.18)} fill={`url(#moonhalo-${p.seed})`} />
          <circle cx={f2(w * 0.8)} cy={f2(h * 0.27)} r={f2(w * 0.075)} fill="#f3ead2" />
          <circle cx={f2(w * 0.775)} cy={f2(h * 0.26)} r={f2(w * 0.018)} fill="#ddd2b6" />
          <circle cx={f2(w * 0.825)} cy={f2(h * 0.28)} r={f2(w * 0.026)} fill="#ddd2b6" />
          <circle cx={f2(w * 0.81)} cy={f2(h * 0.245)} r={f2(w * 0.011)} fill="#ddd2b6" />
        </g>
      ) : null}
      <path d={hill} fill={HILL} stroke={HILL_EDGE} strokeWidth={f2(1.4 * s)} />
      <g clipPath={`url(#${clip})`}>
        <rect x={0} y={f2(surf)} width={f2(w)} height={f2(h)} fill={WATER} />
        {p.glow > 0 ? <rect x={0} y={f2(surf)} width={f2(w)} height={f2(h)} fill={GLOW} opacity={0.55 * p.glow * (0.85 + 0.15 * Math.sin(t * 3))} /> : null}
        {p.moon > 0 ? <ellipse cx={f2(lakeX + w * 0.05)} cy={f2(surf + h * 0.012)} rx={f2(w * 0.05)} ry={f2(h * 0.006)} fill="#f3ead2" opacity={0.5 * p.moon} /> : null}
        <line x1={0} y1={f2(surf)} x2={f2(w)} y2={f2(surf)} stroke={p.glow > 0 ? GLOW : WATER_TOP} strokeWidth={f2(1.6 * s)} />
      </g>
      {p.mist > 0
        ? [0, 1, 2].map((k) => (
            <ellipse key={`m${k}`} cx={f2(lakeX + Math.sin(t * 0.4 + k * 2.1) * w * 0.05 + (k - 1) * w * 0.09)} cy={f2(surf - h * (0.012 + k * 0.01))} rx={f2(w * (0.16 - k * 0.03))} ry={f2(h * 0.014)} fill={CLOUD} opacity={p.mist * (0.32 - k * 0.07)} />
          ))
        : null}
      {p.name ? (
        <Txt x={lakeX} y={rimL.y - h * 0.045} size={fs * 1.25} color="#f3ead2" halo={HILL} anchor="middle" fontFamily={fontFamily}>
          {p.name}
        </Txt>
      ) : null}
      {fountainOf(p, lakeX, surf, h * 0.2, w * 0.05, t, s, fs, theme, fontFamily)}
      {houses}
      {cloud.length ? <path d={cloud[0]} fill={CLOUD} opacity={0.62} /> : null}
      {ruler}
    </g>
  );
};

const Section: React.FC<DrawProps<LakeP> & { fs: number }> = ({ p, w, h, t, unit, theme, fontFamily, fs, reveal }) => {
  const s = unit * 3;
  const surf = h * 0.2;
  const bottom = h * 0.7;
  const left = w * 0.05;
  const right = w * 0.95;
  const cx = w / 2;
  const bowl = `M${f2(left)},${f2(surf)} Q${f2(cx)},${f2(bottom + (bottom - surf) * 0.55)} ${f2(right)},${f2(surf)} Z`;
  const clip = `sec-${p.seed}`;
  // The deep layer's top rises as it fills, and races to the surface in the overturn.
  const layerRest = bottom - (bottom - h * 0.4) * clamp(p.gas, 0, 1);
  const layerTop = layerRest + (surf - layerRest) * ease(p.tip);
  const magmaY = h * 0.93;
  const items: React.ReactNode[] = [];
  // Dissolved gas: dots in the deep layer, more as it fills; in the overturn they swell and rise.
  const dots = Math.round(140 * clamp(p.gas, 0, 1));
  for (let i = 0; i < dots; i++) {
    const x = left + (right - left) * (0.08 + rand(p.seed, `dx${i}`) * 0.84);
    const base = layerTop + (bottom - layerTop) * rand(p.seed, `dy${i}`);
    const rise = p.tip > 0 ? ((t * (0.5 + rand(p.seed, `ds${i}`)) * 0.6 + rand(p.seed, `dp${i}`)) % 1) * (base - surf) * ease(p.tip) : 0;
    const r = (1.6 + rand(p.seed, `dr${i}`) * 1.4 + 3 * ease(p.tip)) * s;
    items.push(<circle key={`d${i}`} cx={f2(x + Math.sin(t * 2 + i) * 2 * s)} cy={f2(base - rise)} r={f2(r)} fill={BUBBLE} opacity={0.55} />);
  }
  // Seep: bubbles climbing cracks from the magma up to the lake bed.
  const seep: React.ReactNode[] = [];
  if (p.seep > 0) {
    const cracks = [-0.22, -0.08, 0.06, 0.18];
    cracks.forEach((c, k) => {
      const x = cx + c * w;
      const top = bottom - (bottom - surf) * 0.05 + Math.abs(c) * h * 0.35;
      seep.push(<line key={`c${k}`} x1={f2(x)} y1={f2(magmaY - h * 0.04)} x2={f2(x + 6 * s)} y2={f2(top)} stroke={MAGMA} strokeWidth={f2(1.2 * s)} opacity={0.35 * p.seep} />);
      for (let j = 0; j < 4; j++) {
        const k01 = (t * 0.45 + j / 4 + k * 0.17) % 1;
        const y = magmaY - h * 0.04 + (top - (magmaY - h * 0.04)) * k01;
        seep.push(<circle key={`b${k}:${j}`} cx={f2(x + 6 * s * k01)} cy={f2(y)} r={f2(3 * s)} fill={BUBBLE} opacity={p.seep * (1 - Math.abs(k01 - 0.5))} />);
      }
    });
  }
  const press =
    p.press > 0 ? (
      <g opacity={p.press}>
        {[-0.25, 0, 0.25].map((c) => (
          <Arrow key={c} x1={cx + c * w} y1={surf + h * 0.04} x2={cx + c * w} y2={surf + (layerRest - surf) * ease(p.press) - 8 * s} color={WATER_TOP} width={4 * s} head={14 * s} />
        ))}
      </g>
    ) : null;
  // The degassing pipe: from the deep layer up through the surface, with a small steady jet.
  const pipeTop = surf - h * 0.06;
  const pipeBase = bottom - h * 0.03;
  const pipeY = pipeBase + (pipeTop - pipeBase) * ease(p.pipe);
  const pipe =
    p.pipe > 0 ? (
      <g>
        <rect x={f2(cx - 5 * s)} y={f2(pipeY)} width={f2(10 * s)} height={f2(pipeBase - pipeY)} fill="#9aa6b2" stroke="#56606b" strokeWidth={f2(0.8 * s)} />
        {[0, 1, 2, 3, 4].map((j) => {
          const k01 = (t * 0.7 + j / 5) % 1;
          const y = pipeBase + (pipeY - pipeBase) * k01;
          return <circle key={j} cx={f2(cx)} cy={f2(y)} r={f2(2.6 * s)} fill={BUBBLE} opacity={0.9 * clamp(p.pipe * 2 - 1, 0, 1)} />;
        })}
        {p.pipe > 0.9 ? fountainOf({ ...p, fountain: 0.35, fountainLabel: undefined }, cx, pipeTop, h * 0.12, w * 0.025, t, s, fs, theme, fontFamily) : null}
      </g>
    ) : null;
  return (
    <g opacity={clamp(reveal * 2, 0, 1)}>
      <defs>
        <clipPath id={clip}>
          <path d={bowl} />
        </clipPath>
        <radialGradient id={`magma-${p.seed}`}>
          <stop offset="0" stopColor="#ffd08a" />
          <stop offset="0.45" stopColor={MAGMA} />
          <stop offset="1" stopColor={MAGMA} stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={0} y={f2(surf)} width={f2(w)} height={f2(h - surf)} fill={ROCK} />
      <ellipse cx={f2(cx)} cy={f2(magmaY + h * 0.03)} rx={f2(w * 0.36)} ry={f2(h * 0.09)} fill={`url(#magma-${p.seed})`} opacity={0.75 + 0.15 * Math.sin(t * 1.6)} />
      {seep}
      <g clipPath={`url(#${clip})`}>
        <rect x={0} y={f2(surf)} width={f2(w)} height={f2(h)} fill={WATER} />
        <rect x={0} y={f2(layerTop)} width={f2(w)} height={f2(h)} fill={DEEP} opacity={p.gas > 0 ? 0.9 : 0} />
        {items}
      </g>
      <path d={bowl} fill="none" stroke={HILL_EDGE} strokeWidth={f2(1.6 * s)} />
      <line x1={f2(left)} y1={f2(surf)} x2={f2(right)} y2={f2(surf)} stroke={WATER_TOP} strokeWidth={f2(2 * s)} />
      {press}
      {pipe}
      {fountainOf(p, cx, surf, h * 0.19, w * 0.09, t, s, fs, theme, fontFamily)}
    </g>
  );
};

/** A foaming column over the water: `fountain` sets its height; spray drifts off the top. */
function fountainOf(p: LakeP, x: number, base: number, maxH: number, halfW: number, t: number, s: number, fs: number, theme: DrawProps<LakeP>["theme"], fontFamily?: string) {
  if (p.fountain <= 0) return null;
  const k = ease(p.fountain);
  const top = base - maxH * k;
  const hw = halfW * (0.6 + 0.4 * k);
  const spray: React.ReactNode[] = [];
  for (let i = 0; i < 18; i++) {
    const a = rand(p.seed, `fa${i}`) * Math.PI;
    const life = (t * 0.8 + rand(p.seed, `fl${i}`)) % 1;
    const r = hw * (0.6 + life * 1.4);
    spray.push(<circle key={i} cx={f2(x + Math.cos(a) * r)} cy={f2(top + life * maxH * 0.35 - Math.sin(a) * hw * 0.4)} r={f2((2 + rand(p.seed, `fr${i}`) * 3) * s)} fill={FOAM} opacity={0.7 * (1 - life) * k} />);
  }
  const labelOn = p.fountainLabel && p.fountain > 0.5 ? clamp((p.fountain - 0.5) * 4, 0, 1) : 0;
  return (
    <g>
      <path d={`M${f2(x - hw)},${f2(base)} Q${f2(x - hw * 0.4)},${f2((base + top) / 2)} ${f2(x - hw * 0.25)},${f2(top)} L${f2(x + hw * 0.25)},${f2(top)} Q${f2(x + hw * 0.4)},${f2((base + top) / 2)} ${f2(x + hw)},${f2(base)} Z`} fill={FOAM} opacity={0.85} />
      {spray}
      {labelOn > 0 ? (
        <g opacity={labelOn}>
          <line x1={f2(x + hw * 1.6)} y1={f2(base)} x2={f2(x + hw * 1.6)} y2={f2(top)} stroke={FOAM} strokeWidth={f2(1.4 * s)} strokeDasharray={`${f2(5 * s)} ${f2(5 * s)}`} />
          <Txt x={x + hw * 1.6 + 10 * s} y={(base + top) / 2} size={fs * 1.05} color={theme.dark ? FOAM : theme.ink} halo={theme.paper} anchor="start" role="digits" fontFamily={fontFamily}>
            {p.fountainLabel!}
          </Txt>
        </g>
      ) : null}
    </g>
  );
}

/** A distance ruler from `x0` to `x1` at height `y`, drawn to `ruler`, ticks every tenth, label at the end. */
function rulerOf(p: LakeP, x0: number, x1: number, y: number, s: number, fs: number, theme: DrawProps<LakeP>["theme"], fontFamily?: string) {
  const k = ease(p.ruler);
  const xe = x0 + (x1 - x0) * k;
  const ticks: React.ReactNode[] = [];
  for (let i = 0; i <= 10; i++) {
    const x = x0 + ((x1 - x0) * i) / 10;
    if (x > xe) break;
    ticks.push(<line key={i} x1={f2(x)} y1={f2(y - (i % 5 === 0 ? 10 : 5) * s)} x2={f2(x)} y2={f2(y)} stroke={FOAM} strokeWidth={f2(1.2 * s)} />);
  }
  const labelOn = p.rulerLabel && p.ruler > 0.6 ? clamp((p.ruler - 0.6) * 4, 0, 1) : 0;
  return (
    <g>
      <line x1={f2(x0)} y1={f2(y)} x2={f2(xe)} y2={f2(y)} stroke={FOAM} strokeWidth={f2(2 * s)} />
      {ticks}
      {labelOn > 0 ? (
        <g opacity={labelOn}>
          <Txt x={x1} y={y + fs * 1.1} size={fs * 1.05} color={theme.dark ? FOAM : theme.ink} halo={theme.paper} anchor="end" role="digits" fontFamily={fontFamily}>
            {p.rulerLabel!}
          </Txt>
        </g>
      ) : null}
    </g>
  );
}
