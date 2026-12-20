import React from "react";
import { AbsoluteFill, interpolate, spring } from "remotion";
import type { Brand, Panel } from "./shortData";
import { popColours, popFont } from "./PopLook";

/**
 * Infographic panels for the pop look. `list` and `versus` take over the top of the frame while the
 * footage shrinks into a picture-in-picture window (see `pipStyles`); `slam` lands one big line over
 * the footage. Panels are what give a talking-head reel its variety between stretches of captions.
 */

const W = 1080;
const H = 1920;
const PANEL_IN = 12;
/** Bar colour for money going out (`versus.negative`). */
const NEGATIVE = "#E5484D";
const PANEL_OUT = 10;

/** Picture-in-picture window (output pixels): a square under the panel. */
export const PIP = { x: 260, y: 1240, w: 560, h: 560, radius: 56 };
/** Where a talking head's face usually sits in the full frame (fraction of height). */
const FACE_Y = 0.32;

const sp = (frame: number, fps: number, damping = 12, mass = 0.6) => spring({ frame, fps, config: { damping, mass, stiffness: 180 } });

export const isFull = (p: Panel) => p.kind !== "slam";

/** 0..1: how far a panel is up at this frame. */
export const panelEnvelope = (frame: number, p: Panel, cut = false): number => {
  if (frame < p.from || frame >= p.to) return 0;
  if (cut) return 1;
  const inn = interpolate(frame - p.from, [0, PANEL_IN], [0, 1], { extrapolateRight: "clamp" });
  const out = interpolate(frame, [p.to - PANEL_OUT, p.to], [1, 0], { extrapolateLeft: "clamp" });
  return Math.min(inn, out);
};

/**
 * Full panels merged into the stretches the PiP stays up for: panels that run back to back (gap of
 * a few frames) share one window, so the footage doesn't pop out to full frame between them.
 */
export const pipBlocks = (panels: readonly Panel[]): Panel[] => {
  const full = panels.filter(isFull).slice().sort((a, b) => a.from - b.from);
  const out: Panel[] = [];
  for (const p of full) {
    const last = out[out.length - 1];
    if (last && p.from - last.to <= PANEL_IN) out[out.length - 1] = { ...last, to: Math.max(last.to, p.to) };
    else out.push({ ...p });
  }
  return out;
};

/** Styles that shrink the footage into the PiP window as `e` goes 0 → 1. */
export const pipStyles = (e: number, faceY = FACE_Y): { outer: React.CSSProperties; inner: React.CSSProperties } => {
  if (e <= 0) return { outer: {}, inner: {} };
  const s = PIP.w / W + 0.08; // a little wider than the window, so the crop has room
  const scale = 1 - (1 - s) * e;
  const faceTo = PIP.y + PIP.h * 0.46;
  const ty = (faceTo - (H / 2 + (faceY * H - H / 2) * s)) * e;
  const inset = `inset(${(PIP.y * e).toFixed(1)}px ${((W - PIP.x - PIP.w) * e).toFixed(1)}px ${((H - PIP.y - PIP.h) * e).toFixed(1)}px ${(PIP.x * e).toFixed(1)}px round ${(PIP.radius * e).toFixed(1)}px)`;
  return { outer: { clipPath: inset }, inner: { transform: `translateY(${ty.toFixed(1)}px) scale(${scale.toFixed(4)})` } };
};

/** Stripe repeat of the panel backdrop, measured across the stripes. */
const STRIPE_PERIOD = 120;

/** Behind the shrunken footage: the brand ink, an accent glow and slowly drifting stripes. */
export const PanelBackdrop: React.FC<{ e: number; frame: number; brand: Brand }> = ({ e, frame, brand }) => {
  if (e <= 0) return null;
  const c = popColours(brand);
  // Stripes on one oversized layer moved along the stripe axis (135deg: down-right). Moving by exactly
  // one period (STRIPE_PERIOD) looks identical, so the wrap is invisible and there is no tile seam.
  // `frame` is the short's frame, so the drift carries on across panels instead of restarting.
  const shift = ((frame * 1.6) % STRIPE_PERIOD) / Math.SQRT2;
  const pad = STRIPE_PERIOD * 2;
  return (
    <AbsoluteFill style={{ opacity: e, backgroundColor: c.ink, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          left: -pad,
          top: -pad,
          width: W + pad * 2,
          height: H + pad * 2,
          backgroundImage: `repeating-linear-gradient(135deg, ${c.paper}08 0 40px, transparent 40px ${STRIPE_PERIOD}px)`,
          transform: `translate(${shift.toFixed(2)}px, ${shift.toFixed(2)}px)`,
        }}
      />
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 30%, ${c.accent}40 0%, transparent 55%)` }} />
    </AbsoluteFill>
  );
};

/** An accent ring around the PiP window. */
export const PipRing: React.FC<{ e: number; brand: Brand }> = ({ e, brand }) => {
  if (e <= 0.02) return null;
  const c = popColours(brand);
  return (
    <div
      style={{
        position: "absolute",
        left: PIP.x - 8,
        top: PIP.y - 8,
        width: PIP.w + 16,
        height: PIP.h + 16,
        borderRadius: PIP.radius + 8,
        border: `8px solid ${c.accent}`,
        opacity: e,
        boxShadow: "0 20px 60px #000a",
      }}
    />
  );
};

const Title: React.FC<{ text: string; t: number; fps: number; brand: Brand }> = ({ text, t, fps, brand }) => {
  const c = popColours(brand);
  const s = sp(t, fps, 12, 0.6);
  return (
    <div style={{ position: "absolute", top: 270, left: 0, width: W, display: "flex", justifyContent: "center" }}>
      <div
        style={{
          transform: `translateY(${((1 - s) * -50).toFixed(1)}px) scale(${(0.8 + 0.2 * s).toFixed(3)})`,
          opacity: s,
          backgroundColor: c.accent,
          color: c.onAccent,
          fontFamily: popFont(brand),
          fontWeight: 900,
          fontSize: 84,
          lineHeight: 1,
          textTransform: "uppercase",
          padding: "18px 40px 20px",
          borderRadius: 18,
          boxShadow: "0 14px 40px #0008",
        }}
      >
        {text}
      </div>
    </div>
  );
};

const ListPanel: React.FC<{ p: Extract<Panel, { kind: "list" }>; frame: number; fps: number; brand: Brand; e: number }> = ({ p, frame, fps, brand, e }) => {
  const c = popColours(brand);
  const t = frame - p.from;
  const shown = p.items.filter((it) => frame >= it.at);
  const newest = shown.length - 1;
  return (
    <AbsoluteFill style={{ opacity: e }}>
      <Title text={p.title} t={t} fps={fps} brand={brand} />
      <div style={{ position: "absolute", top: 440, left: 80, width: W - 160, display: "flex", flexDirection: "column", gap: 34 }}>
        {p.items.map((it, i) => {
          const s = sp(frame - it.at, fps, 11, 0.55);
          if (frame < it.at) return null;
          const hot = i === newest;
          const tick = sp(frame - it.at - 4, fps, 9, 0.5);
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 28, opacity: s, transform: `translateX(${((1 - s) * 120).toFixed(1)}px)` }}>
              <div
                style={{
                  flex: "0 0 auto",
                  width: 92,
                  height: 92,
                  borderRadius: 46,
                  backgroundColor: hot ? c.accent : `${c.paper}26`,
                  border: `4px solid ${c.accent}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transform: `scale(${(0.4 + 0.6 * tick).toFixed(3)})`,
                  fontFamily: popFont(brand),
                  fontWeight: 900,
                  fontSize: 66,
                  color: hot ? c.onAccent : c.accentText,
                }}
              >
                {p.icon ?? "!"}
              </div>
              <div
                style={{
                  fontFamily: popFont(brand),
                  fontWeight: 900,
                  fontSize: 88,
                  lineHeight: 1.0,
                  textTransform: "uppercase",
                  color: hot ? c.accentText : c.paper,
                  opacity: hot ? 1 : 0.82,
                  textShadow: "0 4px 16px #0008",
                }}
              >
                {it.text}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const Bar: React.FC<{ label: string; value?: string; at: number; frame: number; fps: number; top: number; width: number; strong: boolean; negative?: boolean; brand: Brand }> = ({
  label,
  value,
  at,
  frame,
  fps,
  top,
  width,
  strong,
  negative,
  brand,
}) => {
  const c = popColours(brand);
  if (frame < at - 6) return null;
  // Money going out: red, anchored on the right and growing to the left.
  const fill = negative ? NEGATIVE : c.accent;
  const lab = sp(frame - at + 6, fps, 12, 0.6);
  const grow = sp(frame - at, fps, 9, 0.8);
  // A short bar can't hold its value: set it beside the bar instead, in the accent.
  const outside = !!value && width < 380;
  return (
    <div style={{ position: "absolute", top, left: 90, width: W - 180, display: "flex", flexDirection: "column", alignItems: negative ? "flex-end" : "flex-start" }}>
      <div style={{ opacity: lab, transform: `translateY(${((1 - lab) * 24).toFixed(1)}px)`, fontFamily: popFont(brand), fontWeight: 900, fontSize: 80, textTransform: "uppercase", color: c.paper, marginBottom: 18 }}>
        {label}
      </div>
      <div style={{ display: "flex", flexDirection: negative ? "row-reverse" : "row", alignItems: "center", gap: 28 }}>
      <div
        style={{
          height: 124,
          width: Math.max(0, width * grow),
          borderRadius: 18,
          backgroundColor: strong ? fill : negative ? `${NEGATIVE}b3` : `${c.paper}55`,
          display: "flex",
          alignItems: "center",
          justifyContent: negative ? "flex-start" : "flex-end",
          paddingRight: negative ? 0 : 24,
          paddingLeft: negative ? 24 : 0,
          boxShadow: strong ? `0 0 50px ${fill}88` : undefined,
          overflow: "hidden",
        }}
      >
        {value && !outside ? (
          <span style={{ fontFamily: popFont(brand), fontWeight: 900, fontSize: 96, color: negative ? c.paper : c.ink, opacity: grow, whiteSpace: "nowrap" }}>{value}</span>
        ) : null}
      </div>
      {outside ? (
        <span style={{ fontFamily: popFont(brand), fontWeight: 900, fontSize: 110, textTransform: "uppercase", color: c.accent, opacity: grow, whiteSpace: "nowrap", textShadow: "0 6px 24px #000a" }}>{value}</span>
      ) : null}
      </div>
    </div>
  );
};

const VersusPanel: React.FC<{ p: Extract<Panel, { kind: "versus" }>; frame: number; fps: number; brand: Brand; e: number }> = ({ p, frame, fps, brand, e }) => {
  const c = popColours(brand);
  const t = frame - p.from;
  const full = W - 180;
  const aw = full * (p.a.share ?? 1);
  const bw = p.b.share !== undefined ? full * p.b.share : 170;
  const v = p.verdict && p.verdictAt !== undefined && frame >= p.verdictAt ? sp(frame - p.verdictAt, fps, 10, 0.6) : 0;
  return (
    <AbsoluteFill style={{ opacity: e }}>
      <Title text={p.title} t={t} fps={fps} brand={brand} />
      <Bar label={p.a.label} value={p.a.value} at={p.a.at} frame={frame} fps={fps} top={430} width={aw} strong={p.win ? p.win === "a" : aw >= bw} negative={p.negative} brand={brand} />
      <Bar label={p.b.label} value={p.b.value} at={p.b.at} frame={frame} fps={fps} top={720} width={bw} strong={p.win ? p.win === "b" : bw > aw} negative={p.negative} brand={brand} />
      {v > 0 ? (
        <div style={{ position: "absolute", top: 960, left: 0, width: W, display: "flex", justifyContent: "center" }}>
          <div
            style={{
              transform: `rotate(-5deg) scale(${(2.2 - 1.2 * v).toFixed(3)})`,
              opacity: Math.min(1, v * 1.4),
              border: `8px solid ${c.accent}`,
              color: c.accent,
              fontFamily: popFont(brand),
              fontWeight: 900,
              fontSize: 110,
              lineHeight: 1,
              textTransform: "uppercase",
              padding: "14px 34px",
              borderRadius: 16,
              backgroundColor: `${c.ink}cc`,
            }}
          >
            {p.verdict}
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

const SlamPanel: React.FC<{ p: Extract<Panel, { kind: "slam" }>; frame: number; fps: number; brand: Brand }> = ({ p, frame, fps, brand }) => {
  const c = popColours(brand);
  const t = frame - p.from;
  const s = sp(t, fps, 10, 0.5);
  const out = interpolate(frame, [p.to - 6, p.to], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const shake = t < 8 ? Math.sin(t * 2.4) * (8 - t) * 1.6 : 0;
  let emph = false;
  const tokens = p.text.split(/\s+/).filter(Boolean).map((w) => {
    if (w.startsWith("*")) emph = true;
    const on = emph;
    if (w.replace(/[.,!?;:'"]+$/, "").endsWith("*")) emph = false;
    return { word: w.replace(/\*/g, ""), on };
  });
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <AbsoluteFill style={{ background: `linear-gradient(180deg, transparent 40%, ${c.ink}cc 100%)`, opacity: s }} />
      <div style={{ position: "absolute", top: H * 0.6, left: 60, width: W - 120, display: "flex", justifyContent: "center", transform: `translate(${shake.toFixed(1)}px, -50%)` }}>
        <div
          style={{
            transform: `scale(${(1.9 - 0.9 * s).toFixed(3)}) rotate(-3deg)`,
            opacity: Math.min(1, s * 1.5),
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            columnGap: 28,
            fontFamily: popFont(brand),
            fontWeight: 900,
            fontSize: 156,
            lineHeight: 0.95,
            textTransform: "uppercase",
            textAlign: "center",
          }}
        >
          {tokens.map(({ word, on }, i) => (
            <span key={i} style={{ color: on ? c.accentText : c.paper, WebkitTextStroke: `4px ${c.ink}`, paintOrder: "stroke fill", textShadow: "0 10px 30px #000c" }}>
              {word}
            </span>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** All panel overlays (content only; the backdrop and PiP are set up in ShortFromFootage). */
export const PopPanels: React.FC<{ panels: readonly Panel[]; frame: number; fps: number; brand: Brand }> = ({ panels, frame, fps, brand }) => (
  <>
    {panels.map((p, i) => {
      if (frame < p.from || frame >= p.to) return null;
      const e = panelEnvelope(frame, p, !!brand.panelCuts);
      if (p.kind === "list") return <ListPanel key={i} p={p} frame={frame} fps={fps} brand={brand} e={e} />;
      if (p.kind === "versus") return <VersusPanel key={i} p={p} frame={frame} fps={fps} brand={brand} e={e} />;
      return <SlamPanel key={i} p={p} frame={frame} fps={fps} brand={brand} />;
    })}
  </>
);

/** True while any panel that should hide the captions is up. */
export const panelHidesCaptions = (panels: readonly Panel[], frame: number) => panels.some((p) => frame >= p.from && frame < p.to);
