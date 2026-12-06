/** Hero objects for series 007: `mail` (two houses, a parcel in the post), `cryostat` (the gold quantum chandelier), `envelopes` (harvest now, decrypt later). */
import React from "react";
import { mix } from "../../lib/color";
import { clamp, f2 } from "../../lib/math";
import type { CryostatP, EnvelopesP, MailP } from "../paramsObjects";
import { phase, Txt, type DrawProps } from "./common";

type Props<P> = DrawProps<P> & { fs: number };

const House: React.FC<{ x: number; y: number; s: number; col: string; ink: string; label: string; fs: number; fontFamily?: string; paper: string }> = ({ x, y, s, col, ink, label, fs, fontFamily, paper }) => (
  <g>
    <path d={`M ${f2(x - s * 0.55)} ${f2(y - s * 0.5)} L ${f2(x)} ${f2(y - s)} L ${f2(x + s * 0.55)} ${f2(y - s * 0.5)} Z`} fill={col} />
    <rect x={f2(x - s * 0.45)} y={f2(y - s * 0.5)} width={f2(s * 0.9)} height={f2(s * 0.6)} fill={mix(col, "#ffffff", 0.75)} />
    <rect x={f2(x - s * 0.1)} y={f2(y - s * 0.22)} width={f2(s * 0.2)} height={f2(s * 0.32)} fill={col} />
    <rect x={f2(x - s * 0.36)} y={f2(y - s * 0.4)} width={f2(s * 0.16)} height={f2(s * 0.14)} fill={mix(col, "#ffffff", 0.3)} />
    <rect x={f2(x + s * 0.2)} y={f2(y - s * 0.4)} width={f2(s * 0.16)} height={f2(s * 0.14)} fill={mix(col, "#ffffff", 0.3)} />
    <Txt x={x} y={y + s * 0.35} size={fs * 1.1} color={ink} halo={paper} role="hand" fontFamily={fontFamily}>{label}</Txt>
  </g>
);

const Key: React.FC<{ x: number; y: number; s: number; col: string; o?: number }> = ({ x, y, s, col, o = 1 }) => (
  <g opacity={o}>
    <circle cx={f2(x - s * 0.35)} cy={f2(y)} r={f2(s * 0.22)} fill="none" stroke={col} strokeWidth={f2(s * 0.1)} />
    <line x1={f2(x - s * 0.13)} y1={f2(y)} x2={f2(x + s * 0.45)} y2={f2(y)} stroke={col} strokeWidth={f2(s * 0.1)} strokeLinecap="round" />
    <line x1={f2(x + s * 0.3)} y1={f2(y)} x2={f2(x + s * 0.3)} y2={f2(y + s * 0.16)} stroke={col} strokeWidth={f2(s * 0.1)} />
    <line x1={f2(x + s * 0.42)} y1={f2(y)} x2={f2(x + s * 0.42)} y2={f2(y + s * 0.12)} stroke={col} strokeWidth={f2(s * 0.1)} />
  </g>
);

export const Mail: React.FC<Props<MailP>> = ({ p, w, h, theme, reveal, unit, fontFamily, fs, t }) => {
  const sw = theme.stroke * unit;
  const s = Math.min(w * 0.26, h * 0.5); // owner 2026-12-06: the scene read as empty at 0.2
  const gy = h * 0.82;
  const ax = w * 0.16;
  const bx = w * 0.84;
  const top = h * 0.18;
  // The route: a high arc from house to house.
  const at = (u: number) => ({ x: ax + (bx - ax) * u, y: gy - s * 0.9 - Math.sin(Math.PI * u) * (gy - s - top) });
  const route = Array.from({ length: 41 }, (_, i) => at(i / 40)).map((q, i) => `${i ? "L" : "M"} ${f2(q.x)} ${f2(q.y)}`).join(" ");
  const pos = at(p.go);
  const bob = Math.sin(t * 6) * s * 0.02;
  const bs = s * 0.56;
  const col = theme.highlight;
  const mid = at(0.5);
  return (
    <g opacity={phase(reveal, 0, 0.5)}>
      <path d={route} fill="none" stroke={theme.muted} strokeWidth={f2(sw * 0.5)} strokeDasharray={`${f2(sw * 1.5)} ${f2(sw * 1.5)}`} />
      <House x={ax} y={gy} s={s} col={theme.a[0]} ink={theme.ink} label={p.left} fs={fs} fontFamily={fontFamily} paper={theme.paper} />
      <House x={bx} y={gy} s={s} col={theme.a[3]} ink={theme.ink} label={p.right} fs={fs} fontFamily={fontFamily} paper={theme.paper} />
      {p.snoop > 0 ? (
        <g opacity={p.snoop}>
          <circle cx={f2(mid.x)} cy={f2(mid.y + s * 0.75)} r={f2(s * 0.28)} fill={mix(theme.myth, "#000000", 0.4)} />
          <ellipse cx={f2(mid.x)} cy={f2(mid.y + s * 0.72)} rx={f2(s * 0.14)} ry={f2(s * 0.07)} fill="#ffffff" />
          <circle cx={f2(mid.x)} cy={f2(mid.y + s * 0.72)} r={f2(s * 0.045)} fill={INK_DOT} />
          <Key x={mid.x + s * 0.5} y={mid.y + s * 0.95} s={s * 0.4} col={theme.myth} o={clamp(p.snoop * 1.5 - 0.5, 0, 1) * 0.8} />
          <Txt x={mid.x} y={mid.y + s * 1.3} size={fs * 0.9} color={theme.myth} halo={theme.paper} role="hand" fontFamily={fontFamily}>a copy!</Txt>
        </g>
      ) : null}
      <g transform={`translate(${f2(pos.x)} ${f2(pos.y + bob)})`}>
        {p.carry === "padlock-open" ? (
          <g>
            <path d={`M ${f2(-bs * 0.25)} 0 L ${f2(-bs * 0.25)} ${f2(-bs * 0.75)} A ${f2(bs * 0.25)} ${f2(bs * 0.25)} 0 0 1 ${f2(bs * 0.25)} ${f2(-bs * 0.75)} L ${f2(bs * 0.25)} ${f2(-bs * 0.45)}`} fill="none" stroke={col} strokeWidth={f2(bs * 0.1)} strokeLinecap="round" />
            <rect x={f2(-bs * 0.42)} y={0} width={f2(bs * 0.84)} height={f2(bs * 0.66)} rx={f2(bs * 0.1)} fill={col} />
          </g>
        ) : (
          <g>
            <rect x={f2(-bs / 2)} y={f2(-bs / 2)} width={f2(bs)} height={f2(bs)} rx={f2(bs * 0.08)} fill={mix("#C8925A", "#000000", 0.1)} />
            <line x1={f2(-bs / 2)} y1={0} x2={f2(bs / 2)} y2={0} stroke={mix("#C8925A", "#ffffff", 0.4)} strokeWidth={f2(bs * 0.08)} />
            {p.carry === "box-key" ? <Key x={0} y={-bs * 0.72} s={bs * 0.7} col={col} /> : <rect x={f2(-bs * 0.14)} y={f2(-bs * 0.1)} width={f2(bs * 0.28)} height={f2(bs * 0.24)} rx={f2(bs * 0.04)} fill={col} />}
          </g>
        )}
      </g>
    </g>
  );
};
const INK_DOT = "#111111";

export const Cryostat: React.FC<Props<CryostatP>> = ({ p, w, h, theme, reveal, unit, fontFamily, fs, t }) => {
  const sw = theme.stroke * unit;
  const gold = "#E8B95A";
  const draw = (cx: number, top: number, H: number, W: number, o: number, k: string) => {
    const gap = H / (p.tiers + 0.5);
    return (
      <g key={k} opacity={o}>
        {Array.from({ length: p.tiers }, (_, i) => {
          const y = top + gap * (i + 0.5);
          const rw = W * (1 - i * 0.14);
          const next = W * (1 - (i + 1) * 0.14);
          return (
            <g key={i}>
              {i < p.tiers - 1
                ? [-0.36, -0.12, 0.12, 0.36].map((f, j) => (
                    <line key={j} x1={f2(cx + f * rw)} y1={f2(y)} x2={f2(cx + f * next)} y2={f2(y + gap)} stroke={j % 2 ? "#5FA8D3" : "#C47A3A"} strokeWidth={f2(sw * 0.45)} />
                  ))
                : null}
              <rect x={f2(cx - rw / 2)} y={f2(y - gap * 0.09)} width={f2(rw)} height={f2(gap * 0.18)} rx={f2(gap * 0.09)} fill={gold} />
              <rect x={f2(cx - rw / 2)} y={f2(y - gap * 0.09)} width={f2(rw)} height={f2(gap * 0.06)} rx={f2(gap * 0.03)} fill="#FFF1C2" opacity={0.6} />
            </g>
          );
        })}
        <circle cx={f2(cx)} cy={f2(top + H)} r={f2(W * 0.16 * (0.9 + 0.1 * Math.sin(t * 3)))} fill={theme.a[0]} opacity={0.35 * p.cold} />
        <rect x={f2(cx - W * 0.08)} y={f2(top + H - W * 0.05)} width={f2(W * 0.16)} height={f2(W * 0.1)} rx={f2(W * 0.02)} fill={mix(theme.a[0], "#ffffff", 0.4)} opacity={p.cold} />
      </g>
    );
  };
  const H = h * 0.78;
  return (
    <g opacity={phase(reveal, 0, 0.5)}>
      {p.scale > 0 ? draw(w / 2, -h * 0.4 * p.scale, H * (1 + 1.4 * p.scale), w * 0.5 * (1 + 1.4 * p.scale), 0.25 * p.scale, "ghost") : null}
      {draw(w / 2, h * 0.02, H, Math.min(w * 0.5, h * 0.62), 1, "main")}
      {p.caption ? <Txt x={w / 2} y={h * 0.95} size={fs * 0.9} color={theme.ink} halo={theme.paper} role="digits" fontFamily={fontFamily}>{p.caption}</Txt> : null}
    </g>
  );
};

export const Envelopes: React.FC<Props<EnvelopesP>> = ({ p, w, h, theme, reveal, unit, fontFamily, fs }) => {
  const sw = theme.stroke * unit;
  const n = 9;
  const dw = w * 0.5;
  const dx = (w - dw) / 2;
  const dy = h * 0.55;
  const ew = dw * 0.26;
  const eh = ew * 0.62;
  return (
    <g opacity={phase(reveal, 0, 0.5)}>
      <rect x={f2(dx - sw)} y={f2(dy)} width={f2(dw + sw * 2)} height={f2(h * 0.4)} rx={f2(sw)} fill={mix(theme.paper, "#ffffff", 0.08)} stroke={theme.muted} strokeWidth={f2(sw * 0.4)} />
      <rect x={f2(w / 2 - dw * 0.08)} y={f2(dy + h * 0.25)} width={f2(dw * 0.16)} height={f2(h * 0.03)} rx={f2(h * 0.015)} fill={theme.muted} />
      <Txt x={w / 2} y={dy + h * 0.15} size={fs * 0.9} color={theme.ink} halo={theme.paper} role="digits" fontFamily={fontFamily}>RECORDED MESSAGES</Txt>
      {Array.from({ length: n }, (_, i) => {
        const inAt = phase(p.stored, i / n, (i + 1) / n);
        if (inAt <= 0) return null;
        const out = phase(p.opened, i / (n * 1.6), i / (n * 1.6) + 0.4);
        const col = i % 3;
        const tx = dx + dw * (0.18 + 0.32 * col);
        const ty = dy - eh * 0.4 - Math.floor(i / 3) * eh * 0.35 - (1 - inAt) * h * 0.3 - out * h * (0.12 + 0.02 * i);
        return (
          <g key={i} opacity={Math.min(1, inAt * 2)}>
            <rect x={f2(tx - ew / 2)} y={f2(ty)} width={f2(ew)} height={f2(eh)} rx={f2(ew * 0.04)} fill="#F2EBDD" stroke="#00000033" strokeWidth={f2(sw * 0.2)} />
            <path d={`M ${f2(tx - ew / 2)} ${f2(ty)} L ${f2(tx)} ${f2(ty + eh * (0.55 - out * 0.9))} L ${f2(tx + ew / 2)} ${f2(ty)}`} fill="#E3D8C3" stroke="#00000033" strokeWidth={f2(sw * 0.2)} />
            <circle cx={f2(tx)} cy={f2(ty + eh * 0.55)} r={f2(eh * 0.14)} fill={out > 0.5 ? theme.myth : theme.highlight} opacity={1 - out * 0.6} />
          </g>
        );
      })}
      {p.stored > 0.2 ? <Txt x={w * 0.12} y={h * 0.3} size={fs * 1.2} color={theme.highlight} halo={theme.paper} role="hand" fontFamily={fontFamily} opacity={1 - p.opened}>{p.stamp}</Txt> : null}
      {p.opened > 0 ? <Txt x={w * 0.88} y={h * 0.14} size={fs * 1.2} color={theme.myth} halo={theme.paper} role="hand" fontFamily={fontFamily} opacity={p.opened}>{p.later}</Txt> : null}
    </g>
  );
};
