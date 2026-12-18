/** `tally`: hand-drawn tally marks in groups of five (the fifth strikes through), counting up as `count` tweens. */
import { clamp, f2, rand, resolveColor, Txt, type PackDrawProps } from "@stickstage/pack";

type TallyP = { count: number; max: number; color: string; caption?: string; seed: string };

const Tally = ({ p, w, h, unit, theme, reveal, fontFamily, fs }: PackDrawProps<TallyP>) => {
  const n = clamp(p.count, 0, p.max) * reveal;
  // Laid out for `max`, not the current count, so marks never slide while `count` tweens.
  const groups = Math.max(1, Math.ceil(p.max / 5));
  const gw = Math.min(w / groups, h * 0.9);
  const markH = Math.min(h * (p.caption ? 0.62 : 0.8), gw * 1.3);
  const top = (h - markH) / 2 - (p.caption ? fs * 0.6 : 0);
  const stroke = resolveColor(theme, p.color as never, theme.ink);
  const sw = 7 * unit;
  const left = (w - groups * gw) / 2;
  const marks = [];
  for (let i = 0; i < Math.ceil(n); i++) {
    const g = Math.floor(i / 5);
    const k = i % 5;
    const part = clamp(n - i, 0, 1);
    const jx = (rand(p.seed, `x${i}`) - 0.5) * gw * 0.04;
    const jy = (rand(p.seed, `y${i}`) - 0.5) * markH * 0.06;
    if (k < 4) {
      const x = left + g * gw + gw * (0.18 + k * 0.17) + jx;
      marks.push(
        <line
          key={i}
          x1={f2(x)}
          y1={f2(top + jy)}
          x2={f2(x - jx * 2)}
          y2={f2(top + markH * part + jy)}
          stroke={stroke}
          strokeWidth={sw}
          strokeLinecap="round"
        />,
      );
    } else {
      const x0 = left + g * gw + gw * 0.08;
      const x1 = x0 + gw * 0.75 * part;
      marks.push(
        <line
          key={i}
          x1={f2(x0)}
          y1={f2(top + markH * 0.75)}
          x2={f2(x1)}
          y2={f2(top + markH * (0.75 - 0.5 * part))}
          stroke={stroke}
          strokeWidth={sw}
          strokeLinecap="round"
        />,
      );
    }
  }
  return (
    <g>
      {marks}
      {p.caption ? (
        <Txt
          x={w / 2}
          y={top + markH + fs * 1.4}
          size={fs}
          color={theme.ink}
          halo={theme.paper}
          fontFamily={fontFamily}
        >
          {p.caption}
        </Txt>
      ) : null}
    </g>
  );
};

export default Tally;
