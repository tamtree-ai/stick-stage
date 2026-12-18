/** `doc`: a paper object that fills the frame: a newspaper clipping, a typed memo, a redacted secret file, a magazine page, or a stack of proof pages. */
import React from "react";
import { mix } from "../../lib/color";
import { f2 } from "../../lib/math";
import { rand } from "../../lib/seed";
import type { DocP } from "../paramsObjects";
import { resolveColor } from "../theme";
import { phase, Txt, type DrawProps } from "./common";

const PAPER = "#F2EBDD";
const INK = "#1B1B1F";

/** Wrap a title into at most `max` lines of about `per` characters. */
const wrap = (s: string, per: number, max: number): string[] => {
  const out: string[] = [];
  let cur = "";
  for (const word of s.split(" ")) {
    if ((cur + " " + word).trim().length > per && cur) {
      out.push(cur);
      cur = word;
    } else cur = (cur + " " + word).trim();
  }
  if (cur) out.push(cur);
  return out.slice(0, max);
};

export const Doc: React.FC<DrawProps<DocP>> = ({ p, w, h, theme, reveal, unit, fontFamily, t }) => {
  const sw = theme.stroke * unit;
  const ar = p.variant === "news" || p.variant === "secret" ? 1.25 : 0.78;
  const ph = Math.min(h * 0.96, (w * 0.96) / ar);
  const pw = ph * ar;
  const x0 = (w - pw) / 2;
  const y0 = (h - ph) / 2;
  const on = phase(reveal, 0, 0.6);
  const lift = (1 - on) * h * 0.06;
  const pad = pw * 0.07;
  const mono = p.variant === "memo" || p.variant === "secret";
  const per = Math.round(p.variant === "news" ? 26 : 30);
  const titleLines = wrap(p.title, per, 3);
  const ts = Math.min((pw - pad * 2) / (per * (mono ? 0.6 : 0.5)), ph * 0.11);
  let y = y0 + pad;
  const items: React.ReactNode[] = [];
  if (p.kicker) {
    items.push(<Txt key="k" x={x0 + pad} y={y + ts * 0.3} size={ts * 0.42} color={mix(INK, PAPER, 0.35)} halo={PAPER} anchor="start" role="digits" fontFamily={fontFamily}>{p.kicker.toUpperCase()}</Txt>);
    items.push(<line key="kl" x1={f2(x0 + pad)} x2={f2(x0 + pw - pad)} y1={f2(y + ts * 0.75)} y2={f2(y + ts * 0.75)} stroke={INK} strokeWidth={f2(sw * 0.35)} opacity={0.6} />);
    y += ts * 1.3;
  }
  if (p.swipe > 0)
    items.push(<rect key="sw" x={f2(x0 + pad - ts * 0.1)} y={f2(y + ts * 0.1)} width={f2((pw - pad * 2) * p.swipe)} height={f2(ts * 1.15 * titleLines.length)} rx={f2(ts * 0.3)} fill={theme.highlight} opacity={0.45} />);
  titleLines.forEach((l, i) => {
    items.push(<Txt key={`t${i}`} x={x0 + pad} y={y + ts * (0.62 + i * 1.12)} size={ts} color={INK} halo={PAPER} anchor="start" role={mono ? "digits" : "title"} weight={800} fontFamily={fontFamily}>{l}</Txt>);
  });
  y += ts * (titleLines.length * 1.12 + 0.6);
  p.lines.forEach((l, i) => {
    items.push(<Txt key={`l${i}`} x={x0 + pad} y={y + ts * 0.55 * (i + 0.5) * 1.3} size={ts * 0.5} color={mix(INK, PAPER, 0.2)} halo={PAPER} anchor="start" role={mono ? "digits" : "display"} fontFamily={fontFamily}>{l}</Txt>);
  });
  y += ts * 0.72 * p.lines.length + ts * 0.4;
  if (p.digits) {
    const rowLen = 34;
    const rows = Math.ceil(p.digits.length / rowLen);
    for (let r = 0; r < rows; r++)
      items.push(<Txt key={`d${r}`} x={x0 + pw / 2} y={y + ts * 0.6 * (r + 0.6)} size={ts * 0.46} color={INK} halo={PAPER} role="digits" fontFamily={fontFamily}>{p.digits.slice(r * rowLen, (r + 1) * rowLen)}</Txt>);
    y += ts * 0.6 * rows + ts * 0.3;
  }
  // Grey text bars to the bottom: the body copy (two columns on a clipping).
  const cols = p.variant === "news" ? 2 : 1;
  const colW = (pw - pad * 2 - (cols - 1) * pad * 0.6) / cols;
  const barH = ts * 0.22;
  for (let c = 0; c < cols; c++)
    for (let r = 0; y + r * barH * 2.1 < y0 + ph - pad; r++) {
      const len = colW * (0.6 + 0.4 * rand(p.title, `${c}:${r}`));
      const bx = x0 + pad + c * (colW + pad * 0.6);
      const by = y + r * barH * 2.1;
      const red = p.variant === "secret" && rand(p.title, `r${c}:${r}`) > 0.35;
      items.push(<rect key={`b${c}:${r}`} x={f2(bx)} y={f2(by)} width={f2(len)} height={f2(barH)} rx={f2(barH * 0.3)} fill={mix(INK, PAPER, 0.72)} />);
      if (red) items.push(<rect key={`x${c}:${r}`} x={f2(bx - 2)} y={f2(by - barH * 0.4)} width={f2(len * (1 - p.redact))} height={f2(barH * 1.8)} fill={INK} />);
    }
  const stack = p.variant === "proof" ? p.pages : 1;
  return (
    <g opacity={on} transform={`translate(${f2(w / 2)} ${f2(h / 2 + lift)}) rotate(${f2(p.tilt + Math.sin(t * 0.5) * 0.4)}) translate(${f2(-w / 2)} ${f2(-h / 2)})`}>
      {Array.from({ length: stack - 1 }, (_, i) => (
        <rect key={`s${i}`} x={f2(x0 + (stack - 1 - i) * pw * 0.025)} y={f2(y0 - (stack - 1 - i) * ph * 0.02)} width={f2(pw)} height={f2(ph)} rx={f2(pw * 0.01)} fill={mix(PAPER, "#000000", 0.08 + i * 0.03)} transform={`rotate(${f2((i + 1) * 2.2)} ${f2(w / 2)} ${f2(h / 2)})`} />
      ))}
      <rect x={f2(x0 + sw)} y={f2(y0 + sw * 1.6)} width={f2(pw)} height={f2(ph)} fill="#000000" opacity={0.35} rx={f2(pw * 0.01)} />
      <rect x={f2(x0)} y={f2(y0)} width={f2(pw)} height={f2(ph)} rx={f2(pw * 0.01)} fill={PAPER} />
      {items}
      {p.mark ? (
        <g transform={`rotate(-12 ${f2(w / 2)} ${f2(y0 + ph * 0.62)})`} opacity={phase(reveal, 0.5, 1)}>
          <Txt x={w / 2} y={y0 + ph * 0.62} size={Math.min(ts * 1.5, (pw * 0.9) / (p.mark.length * 0.55))} color={resolveColor(theme, p.markColor, theme.myth)} halo={PAPER} role="hand" fontFamily={fontFamily}>{p.mark}</Txt>
        </g>
      ) : null}
    </g>
  );
};
