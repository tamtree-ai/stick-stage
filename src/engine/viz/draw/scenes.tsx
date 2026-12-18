/** Story pictures for series 007: `calendar` (a week torn off day by day) and `doors` (two doors, a lit corridor between). */
import React from "react";
import { mix } from "../../lib/color";
import { clamp, f2 } from "../../lib/math";
import type { CalendarP, DoorsP } from "../paramsPrimes";
import { resolveColor } from "../theme";
import { phase, Txt, type DrawProps } from "./common";

/** A big desk-calendar page for the current day, the week as a strip under it, the current day's note under the strip (dots mark earlier notes). */
export const Calendar: React.FC<DrawProps<CalendarP>> = ({ p, w, h, theme, reveal, fontFamily, unit }) => {
  const sw = theme.stroke * unit;
  const n = p.days.length;
  const at = clamp(p.at, 0, n - 1);
  const cur = Math.round(at);
  const flip = at - Math.floor(at);
  const day = p.days[cur]!;
  const pw = Math.min(w * 0.32, h * 0.62);
  const ph = pw * 1.05;
  const px = w / 2 - pw / 2;
  const py = h * 0.02;
  const amber = resolveColor(theme, day.color, theme.highlight);
  const on = phase(reveal, 0, 0.5);
  // The page being torn: it lifts and folds away above the new one.
  const tear = flip > 0.02 && flip < 0.98 ? flip : 0;
  const stripY = py + ph + h * 0.1;
  const cell = Math.min((w * 0.92) / n, h * 0.2);
  const sx = w / 2 - (cell * n) / 2;
  return (
    <g opacity={on}>
      <rect x={f2(px)} y={f2(py)} width={f2(pw)} height={f2(ph)} rx={f2(pw * 0.06)} fill={mix(theme.paper, "#ffffff", 0.06)} stroke={mix(theme.ink, theme.paper, 0.7)} strokeWidth={f2(sw * 0.4)} />
      <rect x={f2(px)} y={f2(py)} width={f2(pw)} height={f2(ph * 0.24)} rx={f2(pw * 0.06)} fill={amber} opacity={0.9} />
      <Txt x={w / 2} y={py + ph * 0.12} size={ph * 0.12} color="#0B1D26" halo={theme.paper} role="digits" fontFamily={fontFamily}>{day.month ? `${day.day} · ${day.month}` : day.day}</Txt>
      <Txt x={w / 2} y={py + ph * 0.6} size={ph * 0.46} color={theme.ink} halo={theme.paper} role="title" fontFamily={fontFamily}>{day.date}</Txt>
      {tear > 0 ? (
        <g opacity={1 - tear} transform={`translate(${f2(w / 2)} ${f2(py)}) rotate(${f2(-tear * 25)}) translate(${f2(-w / 2)} ${f2(-py - tear * ph * 0.6)})`}>
          <rect x={f2(px)} y={f2(py)} width={f2(pw)} height={f2(ph)} rx={f2(pw * 0.06)} fill={mix(theme.paper, "#ffffff", 0.1)} />
        </g>
      ) : null}
      {p.days.map((d, i) => {
        const x = sx + cell * (i + 0.5);
        const reached = i <= at + 0.01;
        const col = resolveColor(theme, d.color, theme.highlight);
        return (
          <g key={i}>
            <rect x={f2(x - cell * 0.42)} y={f2(stripY)} width={f2(cell * 0.84)} height={f2(cell * 0.84)} rx={f2(cell * 0.14)} fill={i === cur ? col : mix(theme.paper, theme.ink, reached ? 0.12 : 0.05)} opacity={reached ? 1 : 0.6} />
            <Txt x={x} y={stripY + cell * 0.28} size={cell * 0.2} color={i === cur ? "#0B1D26" : theme.muted} halo={theme.paper} role="digits" fontFamily={fontFamily}>{d.day}</Txt>
            <Txt x={x} y={stripY + cell * 0.58} size={cell * 0.3} color={i === cur ? "#0B1D26" : theme.ink} halo={theme.paper} role="digits" fontFamily={fontFamily}>{d.date}</Txt>
            {d.note && reached && i !== cur ? <circle cx={f2(x)} cy={f2(stripY + cell * 0.98)} r={f2(cell * 0.05)} fill={col} opacity={0.8} /> : null}
          </g>
        );
      })}
      {/* One note at a time, the current day's, centred under the strip: seven notes side by side overlapped (owner 2026-12-06). */}
      {day.note ? (
        <Txt x={w / 2} y={stripY + cell * 1.22} size={Math.min(cell * 0.36, (w * 0.9 * 1.8) / Math.max(8, day.note.length))} color={amber} halo={theme.paper} role="hand" fontFamily={fontFamily} opacity={clamp(1 - Math.abs(at - cur) * 2, 0, 1)}>{day.note}</Txt>
      ) : null}
    </g>
  );
};

/** Two doors with what lies behind each; between them a lit corridor where factoring sits. */
export const Doors: React.FC<DrawProps<DoorsP> & { fs: number }> = ({ p, w, h, theme, reveal, fontFamily, unit, fs }) => {
  const sw = theme.stroke * unit;
  const dw = w * 0.24;
  const dh = h * 0.78;
  const top = h * 0.14;
  const on = phase(reveal, 0, 0.6);
  const door = (x: number, label: string, behind: string | undefined, open: number, col: string, side: 1 | -1) => {
    const swing = dw * (1 - open * 0.75);
    const hingeX = side === 1 ? x : x + dw;
    const leafX = side === 1 ? hingeX : hingeX - swing;
    return (
      <g>
        <rect x={f2(x)} y={f2(top)} width={f2(dw)} height={f2(dh)} rx={f2(dw * 0.04)} fill={mix(col, "#000000", 0.75)} stroke={col} strokeWidth={f2(sw * 0.6)} />
        {behind && open > 0.05 ? (
          <Txt x={side === 1 ? (x + swing + x + dw) / 2 : (x + x + dw - swing) / 2} y={top + dh * 0.5} size={Math.min(fs * 1.1, ((dw - swing) * 1.7) / Math.max(6, behind.length))} color={col} halo={theme.paper} role="hand" fontFamily={fontFamily} opacity={open}>{behind}</Txt>
        ) : null}
        <rect x={f2(leafX)} y={f2(top)} width={f2(swing)} height={f2(dh)} rx={f2(dw * 0.04)} fill={mix(theme.paper, col, 0.25)} stroke={col} strokeWidth={f2(sw * 0.6)} />
        <circle cx={f2(side === 1 ? leafX + swing * 0.82 : leafX + swing * 0.18)} cy={f2(top + dh * 0.55)} r={f2(sw * 1.1)} fill={col} />
        <Txt x={x + dw / 2} y={top - fs * 0.8} size={fs * 1.2} color={col} halo={theme.paper} role="title" fontFamily={fontFamily}>{label}</Txt>
      </g>
    );
  };
  const mid = p.middle;
  return (
    <g opacity={on}>
      {door(w * 0.06, p.left, p.leftBehind, clamp(-p.open, 0, 1), theme.myth, -1)}
      {door(w * 0.7, p.right, p.rightBehind, clamp(p.open, 0, 1), theme.truth, 1)}
      {mid > 0 ? (
        <g opacity={mid}>
          <path d={`M ${f2(w * 0.34)} ${f2(top + dh)} L ${f2(w * 0.44)} ${f2(top + dh * 0.25)} L ${f2(w * 0.56)} ${f2(top + dh * 0.25)} L ${f2(w * 0.66)} ${f2(top + dh)} Z`} fill={theme.highlight} opacity={0.14} />
          <line x1={f2(w * 0.5)} y1={f2(top + dh * 0.3)} x2={f2(w * 0.5)} y2={f2(top + dh)} stroke={theme.highlight} strokeWidth={f2(sw * 0.4)} strokeDasharray={`${f2(sw)} ${f2(sw * 1.4)}`} opacity={0.6} />
          <Txt x={w / 2} y={top + dh * 0.62} size={fs * 0.95} color={theme.highlight} halo={theme.paper} role="hand" fontFamily={fontFamily}>{p.middleLabel}</Txt>
        </g>
      ) : null}
    </g>
  );
};
