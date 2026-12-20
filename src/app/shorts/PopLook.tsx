import React from "react";
import { AbsoluteFill, interpolate, spring } from "remotion";
import type { CaptionPage } from "../../engine/text/captions";
import { pageAt } from "../../engine/text/captions";
import { SafeAreaSchema, safeRect } from "../../engine/text/safeArea";
import safeAreaJson from "../../data/safe-area.json";
import { TEXT_FONT } from "../fonts";
import { paletteColours, type Brand } from "./shortData";

/**
 * The "pop" look for podcast shorts: brand-coloured, word-by-word animated captions, a staggered
 * hook card, a lower-third title, a brand bug and a cream end card. Opt in with `brand.look: "pop"`.
 * Colours come from the brand: accent (highlight), ink (dark plate), paper (light text / card).
 */

const W = 1080;
const H = 1920;
const safeArea = SafeAreaSchema.parse(safeAreaJson);
/** Big Shoulders Display (OFL), loaded in ../fonts.ts as "Catch Numbers". The default display font. */
export const CONDENSED = `"Catch Numbers", ${TEXT_FONT}`;
/** Display font for captions and cards: the brand's `font`, else the condensed default. */
export const popFont = (b: Brand) => (b.font ? `"${b.font}", ${TEXT_FONT}` : CONDENSED);

/** Colours come from the brand's palette (`PALETTES` in shortData), default `ember`. */
export const popColours = paletteColours;

const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9%$]/g, "");
/** A word is emphasised if it has a digit or is in the short's emphasis list. */
export const isEmphasis = (word: string, emphasis: ReadonlySet<string>) => /\d/.test(word) || emphasis.has(norm(word));
export const emphasisSet = (list: readonly string[] = []) => new Set(list.flatMap((p) => p.split(/\s+/)).map(norm).filter(Boolean));

const sp = (frame: number, fps: number, damping = 12, mass = 0.6) => spring({ frame, fps, config: { damping, mass, stiffness: 180 } });

/** Word-by-word captions: each word springs in when spoken; the spoken word sits on an accent box. */
export const PopCaptions: React.FC<{ pages: readonly CaptionPage[]; frame: number; fps: number; brand: Brand; emphasis: ReadonlySet<string>; y?: number; hidden?: boolean }> = ({
  pages,
  frame,
  fps,
  brand,
  emphasis,
  y = 0.77,
  hidden,
}) => {
  if (hidden) return null;
  const ms = (frame / fps) * 1000;
  const page = pageAt(pages, ms);
  if (!page) return null;
  const c = popColours(brand);
  const safe = safeRect(safeArea, W, H);
  const size = 112;
  const pageF = frame - (page.startMs / 1000) * fps;
  const lift = interpolate(sp(pageF, fps), [0, 1], [24, 0]);
  return (
    <div
      style={{
        position: "absolute",
        left: safe.x,
        width: safe.w,
        top: y * H,
        transform: `translateY(calc(-50% + ${lift.toFixed(1)}px))`,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "center",
        columnGap: size * 0.32,
        rowGap: size * 0.05,
        fontFamily: popFont(brand),
        fontWeight: 900,
        fontSize: size,
        lineHeight: 1.02,
        textTransform: "uppercase",
        letterSpacing: "0.01em",
      }}
    >
      {page.tokens.map((t, i) => {
        const word = t.text.trim();
        const shown = ms >= t.fromMs - 40;
        const active = ms >= t.fromMs && ms < t.toMs;
        const emph = isEmphasis(word, emphasis);
        const wf = frame - (t.fromMs / 1000) * fps;
        const s = shown ? sp(wf, fps, 10, 0.5) : 0;
        const scale = (0.55 + 0.45 * s) * (emph ? 1.18 : 1);
        const boxIn = active ? sp(wf, fps, 14, 0.4) : 0;
        return (
          <span
            key={i}
            style={{
              position: "relative",
              display: "inline-block",
              opacity: shown ? Math.min(1, s * 1.6) : 0,
              transform: `translateY(${((1 - s) * 30).toFixed(1)}px) scale(${scale.toFixed(3)}) rotate(${active && emph ? -2 : 0}deg)`,
              color: active ? c.paper : emph ? c.accentText : c.paper,
              WebkitTextStroke: active ? undefined : `${Math.round(size * 0.12)}px ${c.ink}`,
              paintOrder: "stroke fill",
              textShadow: active ? undefined : `0 ${Math.round(size * 0.07)}px 0 ${c.ink}`,
              padding: `0 ${size * 0.08}px`,
            }}
          >
            {active ? (
              <span
                style={{
                  position: "absolute",
                  inset: `${-size * 0.02}px ${-size * 0.04}px`,
                  backgroundColor: c.accent,
                  borderRadius: size * 0.14,
                  transform: `scale(${(0.6 + 0.4 * boxIn).toFixed(3)}) rotate(-2deg)`,
                  boxShadow: `0 ${size * 0.07}px 0 ${c.ink}`,
                  zIndex: -1,
                }}
              />
            ) : null}
            <span style={{ position: "relative" }}>{word}</span>
          </span>
        );
      })}
    </div>
  );
};

/** Hook: an ink plate with an accent rule; words drop in one after another, emphasis in accent. */
export const PopHook: React.FC<{ text: string; frame: number; fps: number; to: number; brand: Brand; emphasis: ReadonlySet<string> }> = ({ text, frame, fps, to, brand, emphasis }) => {
  if (!text || frame >= to) return null;
  const c = popColours(brand);
  const safe = safeRect(safeArea, W, H);
  const plate = sp(frame, fps, 13, 0.6);
  const out = interpolate(frame, [to - 6, to], [1, 0], { extrapolateLeft: "clamp" });
  const rule = interpolate(frame, [4, 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const words = text.split(/\s+/);
  if (brand.hookStyle === "glass") {
    // A translucent banner under the bug, small enough to stay above a talking head's eyes.
    return (
      <div style={{ position: "absolute", left: safe.x, width: safe.w, top: safe.y + 76, display: "flex", justifyContent: "center", opacity: out }}>
        <div
          style={{
            transform: `translateY(${((1 - plate) * -40).toFixed(1)}px)`,
            backgroundColor: `${c.ink}8c`,
            backdropFilter: "blur(14px)",
            borderRadius: 22,
            padding: "18px 30px 22px",
            maxWidth: safe.w,
            borderLeft: `10px solid ${c.accent}`,
            boxShadow: "0 12px 36px #0006",
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: 16, fontFamily: popFont(brand), fontWeight: 900, fontSize: 70, lineHeight: 1.0, textTransform: "uppercase" }}>
            {words.map((w, i) => {
              const s = sp(frame - 3 - i * 2.5, fps, 11, 0.5);
              return (
                <span key={i} style={{ display: "inline-block", opacity: s, transform: `translateY(${((1 - s) * 30).toFixed(1)}px)`, color: isEmphasis(w, emphasis) ? c.accentText : c.paper, textShadow: "0 3px 12px #0008" }}>
                  {w}
                </span>
              );
            })}
          </div>
          <div style={{ height: 6, marginTop: 12, borderRadius: 3, backgroundColor: c.accent, width: `${(rule * 100).toFixed(1)}%` }} />
        </div>
      </div>
    );
  }
  return (
    <div style={{ position: "absolute", left: safe.x, width: safe.w, top: H * 0.2, display: "flex", justifyContent: "center", opacity: out }}>
      <div
        style={{
          transform: `translateY(${((1 - plate) * -60).toFixed(1)}px) scale(${(0.85 + 0.15 * plate).toFixed(3)})`,
          backgroundColor: c.ink,
          borderRadius: 24,
          padding: "30px 40px 36px",
          maxWidth: safe.w,
          boxShadow: "0 18px 50px #000a",
          borderTop: `10px solid ${c.accent}`,
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: 22, fontFamily: popFont(brand), fontWeight: 900, fontSize: 96, lineHeight: 1.0, textTransform: "uppercase" }}>
          {words.map((w, i) => {
            const s = sp(frame - 3 - i * 2.5, fps, 11, 0.5);
            return (
              <span key={i} style={{ display: "inline-block", opacity: s, transform: `translateY(${((1 - s) * 40).toFixed(1)}px)`, color: isEmphasis(w, emphasis) ? c.accentText : c.paper }}>
                {w}
              </span>
            );
          })}
        </div>
        <div style={{ height: 8, marginTop: 18, borderRadius: 4, backgroundColor: c.accent, width: `${(rule * 100).toFixed(1)}%`, marginLeft: "auto", marginRight: "auto" }} />
      </div>
    </div>
  );
};

/** Title: a lower-third chip that slides in from the left after the teaser. */
export const PopTitle: React.FC<{ text: string; frame: number; fps: number; from: number; to: number; brand: Brand }> = ({ text, frame, fps, from, to, brand }) => {
  if (!text || frame < from || frame >= to) return null;
  const c = popColours(brand);
  const safe = safeRect(safeArea, W, H);
  const s = sp(frame - from, fps, 14, 0.6);
  const out = interpolate(frame, [to - 8, to], [0, -W], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", left: safe.x, top: H * 0.24, transform: `translateX(${((1 - s) * -W + out).toFixed(1)}px)`, display: "flex", alignItems: "stretch" }}>
      <div style={{ width: 18, backgroundColor: c.accent, borderRadius: "10px 0 0 10px" }} />
      <div style={{ backgroundColor: c.paper, color: c.ink, fontFamily: popFont(brand), fontWeight: 900, fontSize: 80, lineHeight: 1, textTransform: "uppercase", padding: "18px 30px", borderRadius: "0 10px 10px 0", boxShadow: "0 14px 40px #0009" }}>
        {text}
      </div>
    </div>
  );
};

/** Show name on the bug. With `nameAccent: "last"` the last word is in the accent, as some show artwork sets it. */
const ShowName: React.FC<{ name: string; brand: Brand; size: number; light?: boolean }> = ({ name, brand, size, light }) => {
  const c = popColours(brand);
  const parts = name.toUpperCase().split(" ");
  const last = brand.nameAccent === "last" && parts.length > 1 ? parts.pop() : undefined;
  return (
    <span style={{ fontFamily: popFont(brand), fontWeight: 800, fontSize: size, letterSpacing: "0.03em", color: light ? c.paper : c.ink }}>
      {parts.join(" ")}
      {last ? <span style={{ color: c.accent }}> {last}</span> : null}
    </span>
  );
};

export const PopBug: React.FC<{ brand: Brand; frame: number; until: number }> = ({ brand, frame, until }) => {
  if (!brand.name || frame >= until) return null;
  const c = popColours(brand);
  const safe = safeRect(safeArea, W, H);
  return (
    <div style={{ position: "absolute", left: safe.x, top: safe.y, backgroundColor: `${c.ink}e0`, padding: "8px 22px", borderRadius: 12, borderLeft: `8px solid ${c.accent}` }}>
      <ShowName name={brand.name} brand={brand} size={40} light />
    </div>
  );
};

export const PopProgress: React.FC<{ brand: Brand; frame: number; until: number }> = ({ brand, frame, until }) => {
  if (frame >= until) return null;
  const c = popColours(brand);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: 12, backgroundColor: `${c.ink}99` }}>
      <div style={{ height: 12, width: (W * frame) / until, backgroundColor: c.accent }} />
    </div>
  );
};

/** End card: a paper panel rises over the frozen last frame; closing words stagger in. */
export const PopEnd: React.FC<{ frame: number; fps: number; closing: string; brand: Brand; emphasis: ReadonlySet<string> }> = ({ frame, fps, closing, brand, emphasis }) => {
  const c = popColours(brand);
  const rise = sp(frame, fps, 15, 0.7);
  const words = closing.split(/\s+/);
  const cta = sp(frame - 6 - words.length * 2, fps, 12, 0.5);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          width: W - 120,
          transform: `translateY(${((1 - rise) * H * 0.6).toFixed(1)}px)`,
          backgroundColor: c.paper,
          borderRadius: 36,
          padding: "70px 60px",
          boxShadow: "0 30px 80px #000c",
          borderBottom: `16px solid ${c.ink}`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 44,
        }}
      >
        <div style={{ height: 8, width: 160, backgroundColor: c.accent, borderRadius: 4 }} />
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: 22, fontFamily: popFont(brand), fontWeight: 900, fontSize: 104, lineHeight: 1.0, textTransform: "uppercase", textAlign: "center" }}>
          {words.map((w, i) => {
            const s = sp(frame - 6 - i * 2, fps, 11, 0.5);
            return (
              <span key={i} style={{ display: "inline-block", opacity: s, transform: `translateY(${((1 - s) * 36).toFixed(1)}px)`, color: isEmphasis(w, emphasis) ? c.accent : c.ink }}>
                {w}
              </span>
            );
          })}
        </div>
        {brand.name ? (
          <div style={{ opacity: cta, transform: `scale(${(0.8 + 0.2 * cta).toFixed(3)})`, display: "flex", alignItems: "center", gap: 18, backgroundColor: c.ink, padding: "16px 34px", borderRadius: 999 }}>
            <div style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: c.accent }} />
            <span style={{ fontFamily: TEXT_FONT, fontWeight: 700, fontSize: 40, color: c.paper }}>{brand.cta ?? "Full episode"}</span>
          </div>
        ) : null}
        {brand.host ? <div style={{ fontFamily: TEXT_FONT, fontWeight: 600, fontSize: 38, color: c.ink, opacity: cta }}>with {brand.host}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

/** Quote card enter/exit lengths in frames, shared with the footage blur in ShortFromFootage. */
export const QUOTE_IN = 10;
export const QUOTE_OUT = 7;

/** 0..1: how far a quote card is "up" at this frame (drives the footage blur). */
export const quoteEnvelope = (frame: number, from: number, to: number, last: boolean): number => {
  if (frame < from || (!last && frame >= to)) return 0;
  const inn = interpolate(frame - from, [0, QUOTE_IN], [0, 1], { extrapolateRight: "clamp" });
  const out = last ? 1 : interpolate(frame, [to - QUOTE_OUT, to], [1, 0], { extrapolateLeft: "clamp" });
  return Math.min(inn, out);
};

/**
 * Quote card: a bigger version of the end card. It rises over the blurred footage while the line is
 * spoken, then lifts away as the next clip cuts in. `*word*` marks accent words. With `ctaFrom`
 * (the last card) the call to action and host line join it there.
 */
export const PopQuote: React.FC<{ frame: number; fps: number; from: number; to: number; text: string; who?: string; ctaFrom?: number; brand: Brand }> = ({
  frame,
  fps,
  from,
  to,
  text,
  who,
  ctaFrom,
  brand,
}) => {
  const last = ctaFrom !== undefined;
  if (frame < from || (!last && frame >= to)) return null;
  const c = popColours(brand);
  const t = frame - from;
  const rise = sp(t, fps, 15, 0.7);
  const leave = last ? 0 : interpolate(frame, [to - QUOTE_OUT, to], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const words = text.split(/\s+/).filter(Boolean);
  const plain = text.replace(/\*/g, "");
  const size = plain.length <= 42 ? 132 : plain.length <= 62 ? 116 : 102;
  let emph = false;
  const tokens = words.map((w) => {
    const open = w.startsWith("*");
    if (open) emph = true;
    const on = emph;
    if (w.replace(/[.,!?;:'"]+$/, "").endsWith("*")) emph = false;
    return { word: w.replace(/\*/g, ""), on };
  });
  const tail = sp(t - 8 - tokens.length * 2, fps, 12, 0.5);
  const cta = last ? sp(frame - ctaFrom, fps, 12, 0.5) : 0;
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          width: W - 80,
          transform: `translateY(${((1 - rise) * H * 0.6 - leave * H * 0.35).toFixed(1)}px) scale(${(1 - 0.06 * leave).toFixed(3)})`,
          opacity: 1 - leave,
          backgroundColor: c.paper,
          borderRadius: 40,
          padding: "80px 56px 76px",
          boxShadow: "0 30px 80px #000c",
          borderBottom: `18px solid ${c.ink}`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 46,
        }}
      >
        <div style={{ height: 10, width: 180, backgroundColor: c.accent, borderRadius: 5 }} />
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: size * 0.22, fontFamily: popFont(brand), fontWeight: 900, fontSize: size, lineHeight: 0.98, textTransform: "uppercase", textAlign: "center" }}>
          {tokens.map(({ word, on }, i) => {
            const s = sp(t - 6 - i * 2, fps, 11, 0.5);
            return (
              <span key={i} style={{ display: "inline-block", opacity: s, transform: `translateY(${((1 - s) * 40).toFixed(1)}px)`, color: on || /\d/.test(word) ? c.accent : c.ink }}>
                {word}
              </span>
            );
          })}
        </div>
        {who ? (
          <div style={{ opacity: tail, fontFamily: TEXT_FONT, fontWeight: 700, fontSize: 38, color: c.ink, letterSpacing: "0.02em" }}>
            <span style={{ color: c.accent }}>— </span>
            {who}
          </div>
        ) : null}
        {last && brand.name ? (
          // Grows open when the clip ends, so the card doesn't carry an empty gap before then.
          <div style={{ height: `${(Math.min(1, cta) * 172).toFixed(1)}px`, marginTop: `${((Math.min(1, cta) - 1) * 46).toFixed(1)}px`, overflow: "hidden", display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
            <div style={{ opacity: cta, transform: `scale(${(0.8 + 0.2 * cta).toFixed(3)})`, display: "flex", alignItems: "center", gap: 18, backgroundColor: c.ink, padding: "20px 38px", borderRadius: 999 }}>
              <div style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: c.accent }} />
              <span style={{ fontFamily: TEXT_FONT, fontWeight: 700, fontSize: 44, color: c.paper }}>{brand.cta ?? "Full episode"}</span>
            </div>
            {brand.host ? <div style={{ opacity: cta, fontFamily: TEXT_FONT, fontWeight: 600, fontSize: 38, color: c.ink }}>with {brand.host}</div> : null}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

/**
 * Camera motion for the pop look: a slow push-in across each span, a punch-in on every jump cut,
 * and a small bump when an emphasis word is spoken. Returns a scale factor for the video.
 */
export const popZoom = (spanFrame: number, spanFrames: number, jumpIn: boolean, bumps: readonly number[], frame: number): number => {
  const push = 1 + 0.06 * (spanFrame / Math.max(1, spanFrames));
  const punch = jumpIn ? interpolate(spanFrame, [0, 10], [0.04, 0], { extrapolateRight: "clamp" }) : 0;
  let bump = 0;
  for (const b of bumps) {
    const d = frame - b;
    if (d >= 0 && d < 14) bump = Math.max(bump, 0.045 * Math.sin((Math.PI * Math.min(d, 4)) / 8) * interpolate(d, [4, 14], [1, 0], { extrapolateLeft: "clamp" }));
  }
  return push + punch + bump;
};

/**
 * Colour grades for footage. `warm`: warmer, punchier, sharpened, with a soft vignette. `crisp`: neutral
 * (no tint), a light sharpen and a little contrast. For soft video-call footage, also pre-sharpen the
 * source (denoise, 4K lanczos upscale, unsharp): sharpening the final 1080-wide frame comes too late.
 */
export const GRADES = {
  warm: { filter: "url(#ss-sharpen) contrast(1.08) saturate(1.14) brightness(1.03) sepia(0.12)", tint: "#ffae6a", tintOpacity: 0.16 },
  crisp: { filter: "url(#ss-sharpen) contrast(1.05) saturate(1.04)", tint: "#ffffff", tintOpacity: 0 },
} as const;
export type GradeName = keyof typeof GRADES;

/** Wraps the footage layer in a grade. Overlays (captions, cards) stay outside it. */
export const Graded: React.FC<{ grade?: GradeName; children: React.ReactNode }> = ({ grade, children }) => {
  if (!grade) return <>{children}</>;
  const g = GRADES[grade];
  return (
    <AbsoluteFill>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <filter id="ss-sharpen" colorInterpolationFilters="sRGB">
          <feConvolveMatrix order={3} kernelMatrix="0 -0.55 0 -0.55 3.2 -0.55 0 -0.55 0" preserveAlpha />
        </filter>
        <filter id="ss-sharpen-strong" colorInterpolationFilters="sRGB">
          <feConvolveMatrix order={3} kernelMatrix="-0.15 -0.6 -0.15 -0.6 4 -0.6 -0.15 -0.6 -0.15" preserveAlpha />
        </filter>
      </svg>
      <AbsoluteFill style={{ filter: g.filter }}>{children}</AbsoluteFill>
      <AbsoluteFill style={{ backgroundColor: g.tint, opacity: g.tintOpacity, mixBlendMode: "soft-light" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, transparent 55%, #0000004d 100%)" }} />
    </AbsoluteFill>
  );
};
