/**
 * Look 2.0 photos (`image` with `frame: "bleed"`): no mount or border. The photo is toned into the
 * palette (a duotone from the ground's shadow to cream), its edges feather into the ground, one side
 * can fade out fully for text, it pushes in slowly, and an optional lower-third names it.
 */
import React from "react";
import { mix } from "../../lib/color";
import { f2 } from "../../lib/math";
import type { ImageP } from "../params";
import { phase, Txt, type DrawProps } from "./common";

const hex = (c: string) => {
  const m = /^#([0-9a-f]{6})/i.exec(c);
  const v = m ? parseInt(m[1]!, 16) : 0x0b1d26;
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((x) => x / 255) as [number, number, number];
};

export const BleedImage: React.FC<
  DrawProps<ImageP> & { src: string; image: { width: number; height: number }; id: string; progress: number }
> = ({ p, w, h, theme, reveal, unit, fontFamily, src, image, id, progress }) => {
  const u = Math.min(1, Math.max(0, progress));
  const zoom = p.from.zoom + (p.to.zoom - p.from.zoom) * u;
  const cx = p.from.x + (p.to.x - p.from.x) * u;
  const cy = p.from.y + (p.to.y - p.from.y) * u;
  const ar = image.width / image.height;
  const ih = Math.max(w / ar, h) * zoom;
  const iw = ih * ar;
  const x = w / 2 - cx * iw;
  const y = h / 2 - cy * ih;
  const dark = hex(theme.dark ? mix(theme.paper, "#000000", 0.2) : "#0B1D26");
  const light = hex("#F4EEE1");
  const g = p.grade ?? 0.85;
  // Duotone per channel: luminance 0 → the ground's shadow, 1 → cream; blended with the photo by `grade`.
  const table = (i: number) => `${f2(dark[i]!)} ${f2(light[i]!)}`;
  const filter = `bleed-grade-${id}`;
  const mask = `bleed-mask-${id}`;
  const edge = Math.min(w, h) * 0.12;
  const side = (s: ImageP["fade"]) => (p.fade === s ? 0.55 : 0);
  const sw = theme.stroke * unit;
  const fs = Math.min(w, h) * 0.07;
  const on = phase(reveal, 0, 1);
  const lower = p.name ? phase(reveal, 0.5, 1) : 0;
  const lx = p.fade === "left" ? w * 0.06 : p.fade === "right" ? w * 0.55 : w * 0.06;
  return (
    <g opacity={on}>
      <defs>
        <filter id={filter} colorInterpolationFilters="sRGB">
          <feColorMatrix type="saturate" values={f2(1 - g)} result="desat" />
          <feColorMatrix
            in="desat"
            type="matrix"
            values={`${f2(0.3 * g + (1 - g))} ${f2(0.59 * g)} ${f2(0.11 * g)} 0 0  ${f2(0.3 * g)} ${f2(0.59 * g + (1 - g))} ${f2(0.11 * g)} 0 0  ${f2(0.3 * g)} ${f2(0.59 * g)} ${f2(0.11 * g + (1 - g))} 0 0  0 0 0 1 0`}
            result="mono"
          />
          <feComponentTransfer in="mono" result="tone">
            <feFuncR type="table" tableValues={g > 0 ? table(0) : "0 1"} />
            <feFuncG type="table" tableValues={g > 0 ? table(1) : "0 1"} />
            <feFuncB type="table" tableValues={g > 0 ? table(2) : "0 1"} />
          </feComponentTransfer>
          <feBlend in="tone" in2="SourceGraphic" mode="normal" />
        </filter>
        <linearGradient id={`${mask}-x`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset={f2(Math.max(edge / w, side("left")))} stopColor="#fff" stopOpacity="1" />
          <stop offset={f2(1 - Math.max(edge / w, side("right")))} stopColor="#fff" stopOpacity="1" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${mask}-y`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset={f2(edge / h)} stopColor="#fff" stopOpacity="1" />
          <stop offset={f2(1 - Math.max(edge / h, side("bottom")))} stopColor="#fff" stopOpacity="1" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`${mask}-xm`} maskUnits="userSpaceOnUse" x={0} y={0} width={w} height={h}>
          <rect x={0} y={0} width={w} height={h} fill={`url(#${mask}-x)`} />
        </mask>
        <mask id={mask} maskUnits="userSpaceOnUse" x={0} y={0} width={w} height={h}>
          <rect x={0} y={0} width={w} height={h} fill={`url(#${mask}-y)`} mask={`url(#${mask}-xm)`} />
        </mask>
      </defs>
      <g mask={`url(#${mask})`}>
        <image href={src} x={f2(x)} y={f2(y)} width={f2(iw)} height={f2(ih)} preserveAspectRatio="none" filter={`url(#${filter})`} />
      </g>
      {p.name ? (
        <g opacity={lower}>
          {p.kicker ? (
            <Txt x={lx} y={h * 0.78} size={fs * 0.55} color={theme.highlight} halo={theme.paper} anchor="start" role="digits" fontFamily={fontFamily}>
              {p.kicker.toUpperCase()}
            </Txt>
          ) : null}
          <Txt x={lx} y={h * 0.86} size={fs} color={theme.ink} halo={theme.paper} anchor="start" role="title" fontFamily={fontFamily}>
            {p.name}
          </Txt>
          <rect x={f2(lx)} y={f2(h * 0.86 + fs * 0.62)} width={f2(Math.min(w * 0.3, p.name.length * fs * 0.32) * lower)} height={f2(sw * 0.6)} rx={f2(sw * 0.3)} fill={theme.highlight} />
        </g>
      ) : null}
    </g>
  );
};
