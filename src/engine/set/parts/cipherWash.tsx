/**
 * Look 2.0 ground (`explainer-cipher`, series 007): deep ink-teal with soft light pools, a vignette,
 * fine film grain and faint digit rain round the edges. Nothing here is ever a still slide: the
 * pools drift, the rain falls slowly and a few digits glint amber and fade (one every 2-3 s).
 * Frame-pure and seeded (AGENTS.md rule 1).
 *
 * Colours come from the palette: `wallA`/`wallB` the ink, `shade` the deepest corner, `accent` the
 * warm pool (amber), `sky` the cool pool (mint), `detail` the digits (cream).
 */
import React from "react";
import { f2 } from "../../lib/math";
import { noise, rand, randRange } from "../../lib/seed";
import { roleFont } from "../../text/fonts";
import type { PartComponent } from "./types";

/** Digit rain: px per second it falls, and its row height as a share of frame height. */
const RAIN_SPEED = 9;
const ROW = 30 / 1080;
/** How long one amber glint lives, in seconds, and how many are in flight. */
const GLINT_S = 2.6;
const GLINTS = 5;

/** One seeded row of digits, as long as `n`. */
const digitRow = (seed: string, row: number, n: number): string => {
  let s = "";
  for (let i = 0; i < n; i++) s += Math.floor(rand(seed, `d${row}-${i}`) * 10);
  return s;
};

export const CipherWash: PartComponent = ({ palette: pal, W, H, prefix, seed, frame = 0, fontFamily }) => {
  const t = frame / 30;
  const id = `${prefix}-cw`;
  const row = H * ROW;
  const size = row * 0.73;
  const advance = size * 0.6 + size * 0.27;
  const cols = Math.ceil(W / advance) + 2;
  const fall = t * RAIN_SPEED;
  const shift = Math.floor(fall / row);
  const off = fall - shift * row;
  const rows = Math.ceil(H / row) + 2;
  const mono = roleFont("digits", fontFamily ?? "monospace");
  // The light pools drift slowly round their homes.
  const warm = { x: W * (0.78 + 0.04 * noise(seed, "wx", t * 0.05)), y: H * (0.4 + 0.05 * noise(seed, "wy", t * 0.04)) };
  const cool = { x: W * (0.1 + 0.04 * noise(seed, "cx", t * 0.045)), y: H * (1 + 0.04 * noise(seed, "cy", t * 0.05)) };
  // Grain changes every other frame (a still grain reads as a dirty lens).
  const grainSeed = Math.floor(frame / 2) % 97;
  const glints = Array.from({ length: GLINTS }, (_, i) => {
    const life = (t / GLINT_S + rand(seed, `gp${i}`)) % 1;
    const gen = Math.floor(t / GLINT_S + rand(seed, `gp${i}`));
    // Glints keep to the edges, where the rain shows.
    const side = rand(seed, `gs${i}-${gen}`);
    const gx = side < 0.5 ? W * randRange(seed, `gx${i}-${gen}`, 0.01, 0.2) : W * randRange(seed, `gx${i}-${gen}`, 0.8, 0.99);
    const gy = H * randRange(seed, `gy${i}-${gen}`, 0.06, 0.94);
    return { x: gx, y: gy, d: Math.floor(rand(seed, `gd${i}-${gen}`) * 10), o: Math.sin(Math.PI * life) };
  });
  return (
    <g>
      <defs>
        {/* Wide and soft: a short radius drew a visible oval on the brighter chapter inks. */}
        <radialGradient id={`${id}-base`} cx="0.5" cy="0.45" r="1.05">
          <stop offset="0" stopColor={pal.wallB} />
          <stop offset="0.45" stopColor={pal.wallA} />
          <stop offset="1" stopColor={pal.shade} />
        </radialGradient>
        <radialGradient id={`${id}-warm`}>
          <stop offset="0" stopColor={pal.accent} stopOpacity="0.16" />
          <stop offset="1" stopColor={pal.accent} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-cool`}>
          <stop offset="0" stopColor={pal.sky} stopOpacity="0.1" />
          <stop offset="1" stopColor={pal.sky} stopOpacity="0" />
        </radialGradient>
        {/* The rain shows round the edges only; the middle belongs to the figures. */}
        <radialGradient id={`${id}-edge`} cx="0.5" cy="0.5" r="0.7">
          <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" stopOpacity="1" />
        </radialGradient>
        <mask id={`${id}-mask`} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
          <rect width={W} height={H} fill={`url(#${id}-edge)`} />
        </mask>
        <radialGradient id={`${id}-vig`} cx="0.5" cy="0.5" r="0.9">
          <stop offset="0.5" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.4" />
        </radialGradient>
        <filter id={`${id}-grain`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={grainSeed} stitchTiles="stitch" />
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.09 0" />
        </filter>
      </defs>
      <rect width={W} height={H} fill={pal.wallA} />
      <rect width={W} height={H} fill={`url(#${id}-base)`} />
      <ellipse cx={f2(warm.x)} cy={f2(warm.y)} rx={f2(W * 0.47)} ry={f2(H * 0.65)} fill={`url(#${id}-warm)`} />
      <ellipse cx={f2(cool.x)} cy={f2(cool.y)} rx={f2(W * 0.57)} ry={f2(H * 0.74)} fill={`url(#${id}-cool)`} />
      <g mask={`url(#${id}-mask)`} fontFamily={mono} fontWeight={600} fontSize={f2(size)} fill={pal.detail}>
        <g opacity={0.032}>
          {Array.from({ length: rows }, (_, r) => (
            <text key={r} x={f2(-advance)} y={f2((r - 1) * row + off)} letterSpacing={f2(size * 0.27)}>
              {digitRow(seed, r - shift, cols)}
            </text>
          ))}
        </g>
        {glints.map((g, i) => (
          <text key={i} x={f2(g.x)} y={f2(g.y)} fill={pal.accent} opacity={f2(0.55 * g.o)} textAnchor="middle">
            {g.d}
          </text>
        ))}
      </g>
      <rect width={W} height={H} fill={`url(#${id}-vig)`} />
      <rect width={W} height={H} filter={`url(#${id}-grain)`} />
    </g>
  );
};
