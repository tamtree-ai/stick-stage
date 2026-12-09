/** Racetrack Playa ground-plane geometry for `playa` (series 010), shared by the drawer and the focus anchors. Pure maths, no React. */
import { clamp } from "../lib/math";
import { rand } from "../lib/seed";
import type { PlayaP } from "./paramsStones";

export const ease = (x: number) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);

/** Horizon height (share of the box) and the depth falloff of the ground plane. */
export const PLAYA_HORIZON = 0.38;
export const K = 12;
const NEAR = 1.02;
const s1 = 1 / (1 + K);

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mix = (a: string, b: string, k: number) => {
  const [x, y] = [hex(a), hex(b)];
  return `#${x.map((v, i) => Math.round(v + ((y[i] ?? v) - v) * clamp(k, 0, 1)).toString(16).padStart(2, "0")).join("")}`;
};

export type Proj = { w: number; h: number; H0: number };
export const scaleAt = (z: number) => 1 / (1 + z * K);
export const yAt = (P: Proj, z: number) => P.H0 + (P.h * NEAR - P.H0) * ((scaleAt(z) - s1) / (1 - s1));
export const project = (P: Proj, X: number, z: number) => {
  const sc = scaleAt(z);
  return { x: P.w / 2 + X * P.w * 0.5 * sc, y: yAt(P, z), sc };
};
/** Screen point (fractions of the box) back to the ground plane. */
const unproject = (P: Proj, fx: number, fy: number) => {
  const y = Math.max(fy * P.h, P.H0 + 1);
  const sc = s1 + ((y - P.H0) / (P.h * NEAR - P.H0)) * (1 - s1);
  return { X: (fx * P.w - P.w / 2) / (P.w * 0.5 * sc), z: (1 / sc - 1) / K };
};

type Rock = { X0: number; z0: number; Xc: number; zc: number; X1: number; z1: number; r: number; i: number };
export const along = (r: Rock, m: number) => {
  const a = (1 - m) * (1 - m);
  const b = 2 * m * (1 - m);
  const c = m * m;
  return { X: a * r.X0 + b * r.Xc + c * r.X1, z: a * r.z0 + b * r.zc + c * r.z1 };
};

/** The rocks: the hero at its screen spot, the rest seeded across the bed; every path runs from far-left toward near-right (one wind). */
export const playaRocks = (p: PlayaP, w: number, h: number): Rock[] => {
  const P = { w, h, H0: h * PLAYA_HORIZON };
  const hero = unproject(P, p.heroX, p.heroY);
  const rocks: Rock[] = [];
  const pathOf = (X1: number, z1: number, r: number, i: number, len: number, bend: number): Rock => {
    const X0 = X1 - len * 1.4;
    const z0 = z1 + len * 0.55;
    return { X0, z0, Xc: (X0 + X1) / 2 + bend, zc: (z0 + z1) / 2 + bend * 0.2, X1, z1, r, i };
  };
  rocks.push(pathOf(hero.X, hero.z, 0.62 * p.heroSize, 0, 0.75, -0.35));
  for (let i = 1; i < p.count; i++) {
    const z1 = 0.06 + rand(p.seed, `z${i}`) * 0.7;
    const span = 1.15 / scaleAt(z1);
    let X1 = (rand(p.seed, `x${i}`) * 2 - 1) * span;
    // Keep the left third of the foreground (where the cast stands) and the hero's spot clear.
    if (z1 < 0.25 && X1 < -0.2 * span) X1 = -X1 * 0.6 + 0.3;
    if (Math.abs(X1 - hero.X) < 0.9 && Math.abs(z1 - hero.z) < 0.12) X1 += 1.6;
    const r = 0.16 + rand(p.seed, `r${i}`) * 0.2;
    rocks.push(pathOf(X1, z1, r, i, 0.35 + rand(p.seed, `l${i}`) * 0.55, (rand(p.seed, `b${i}`) - 0.5) * 0.9));
  }
  return rocks;
};

/** Screen point of the hero rock (focus `rock`) and the middle of its trail (focus `trail`). */
export const playaAnchors = (p: PlayaP, w: number, h: number) => {
  const P = { w, h, H0: h * PLAYA_HORIZON };
  const hero = playaRocks(p, w, h)[0]!;
  const m = clamp(p.move + p.drift * p.push, 0, 1);
  const at = along(hero, m);
  const mid = along(hero, m * 0.45);
  const a = project(P, at.X, at.z);
  const b = project(P, mid.X, mid.z);
  return { rock: { x: a.x, y: a.y }, trail: { x: b.x, y: b.y }, field: { x: w * 0.5, y: h * 0.5 }, sky: { x: w * 0.5, y: h * 0.22 } };
};
