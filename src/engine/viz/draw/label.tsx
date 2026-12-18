/** `label`: free text on the frame. Look 2.0 picks the voice by `font`, shrinks long text to the box, and can draw a marker swipe. */
import React from "react";
import { f2 } from "../../lib/math";
import type { LabelP } from "../params";
import { resolveColor } from "../theme";
import { phase, Txt, type DrawProps } from "./common";

export const Label: React.FC<DrawProps<LabelP>> = ({ p, w, h, theme, reveal, fontFamily }) => {
  // Look 2.0: long text shrinks to its box instead of running off the frame (older looks unchanged).
  const size = theme.modern ? Math.min(p.size * h, (w * 0.96) / (p.text.length * (p.font === "digits" ? 0.68 : 0.56) + 0.8)) : p.size * h;
  const x = p.align === "start" ? 0 : p.align === "end" ? w : w / 2;
  const col = resolveColor(theme, p.color);
  // Width estimate for the pill (Montserrat bold ≈ 0.62 em per character).
  const tw = Math.min(w, p.text.length * size * 0.62 + size);
  const px = p.align === "start" ? 0 : p.align === "end" ? w - tw : (w - tw) / 2;
  return (
    <g opacity={phase(reveal, 0, 1)}>
      {p.swipe ? (
        <path
          d={`M ${f2(px + size * 0.1)} ${f2(h / 2 + size * 0.05)} L ${f2(px + size * 0.1 + (tw - size * 0.2) * p.swipe)} ${f2(h / 2 - size * 0.02)}`}
          stroke={theme.highlight}
          strokeWidth={f2(size * 0.62)}
          strokeLinecap="round"
          opacity={0.38}
        />
      ) : null}
      {p.pill ? (
        <rect
          x={f2(px)}
          y={f2(h / 2 - size * (theme.modern ? 0.8 : 0.75))}
          width={f2(tw)}
          height={f2(size * (theme.modern ? 1.6 : 1.5))}
          rx={f2(size * (theme.modern ? 0.8 : 0.4))}
          {...(theme.modern ? { fill: "rgba(244,238,225,0.08)", stroke: "rgba(244,238,225,0.16)", strokeWidth: f2(Math.max(1, size * 0.05)) } : { fill: theme.paper, opacity: 0.92 })}
        />
      ) : null}
      <Txt
        x={x + (p.align === "start" ? size * 0.5 : p.align === "end" ? -size * 0.5 : 0)}
        y={h / 2}
        size={size}
        color={col}
        halo={theme.paper}
        anchor={p.align}
        weight={p.weight}
        italic={p.italic}
        fontFamily={fontFamily}
        role={theme.modern ? (p.font ?? "title") : undefined}
      >
        {p.text}
      </Txt>
    </g>
  );
};
