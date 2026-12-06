import React from "react";
import { easeOutBack } from "../lib/easing";
import { clamp } from "../lib/math";
import { pageAt, type CaptionPage } from "./captions";
import { SUBTITLE } from "./layout";
import { safeRect, type SafeArea } from "./safeArea";

export type TextStyle = {
  fontFamily: string;
  /** Fill for normal words. */
  color?: string;
  /** Fill for the word being spoken. */
  highlight?: string;
  outline?: string;
};

export type SubtitlesProps = {
  pages: readonly CaptionPage[];
  frame: number;
  fps: number;
  width: number;
  height: number;
  safeArea: SafeArea;
  style: TextStyle;
  /** Vertical center of the caption block, fraction of frame height (clamped to the safe area). */
  y?: number;
  fontSize?: number;
  /** Hide (e.g. while slam text shows the same word). */
  hidden?: boolean;
  /** How narrator (voice-over) pages differ from dialog. Default italic. */
  narratorStyle?: "italic" | "boxed";
  direction?: "ltr" | "rtl";
  /** `plain`: film subtitles. White, medium weight, a soft shadow; no outline, highlight or pop.
   * `modern` (Look 2.0): word-timed like `bold`, but cream on a soft shadow, no outline or pop; the
   * spoken word changes colour only. Pass the reading face (Inter) as `style.fontFamily`. */
  look?: "bold" | "plain" | "modern";
};

/** Frames for a new page to pop in. */
const POP_FRAMES = 3;

/**
 * Bold outlined word-timed subtitles. The spoken word gets a second cue besides color: it
 * lifts and grows slightly, so it still reads without color (and in grayscale previews).
 * Spaces are separate text nodes so the grown word never eats its neighbours' gaps.
 */
export const Subtitles: React.FC<SubtitlesProps> = ({ pages, frame, fps, width, height, safeArea, style, y = SUBTITLE.y, fontSize = SUBTITLE.fontSize, hidden, narratorStyle = "italic", direction = "ltr", look = "bold" }) => {
  if (hidden) return null;
  const ms = (frame / fps) * 1000;
  const page = pageAt(pages, ms);
  if (!page) return null;
  if (look === "plain") return <PlainSubtitle text={lineText(pages, page)} italic={page.narrator} y={y} fontSize={fontSize} width={width} height={height} fontFamily={style.fontFamily} direction={direction} />;
  if (look === "modern") return <ModernSubtitle page={page} ms={ms} y={y} fontSize={fontSize} width={width} height={height} safeArea={safeArea} fontFamily={style.fontFamily} direction={direction} />;
  const safe = safeRect(safeArea, width, height);
  const cy = clamp(y * height, safe.y + fontSize * 1.3, safe.y + safe.h - fontSize * 1.3);
  const pageFrame = frame - (page.startMs / 1000) * fps;
  const pop = 0.86 + 0.14 * easeOutBack(pageFrame / POP_FRAMES, 2);
  const outline = style.outline ?? SUBTITLE.outline;
  // Voice-over reads apart from dialog: italic, or on a dark box, in the same place.
  const boxed = page.narrator && narratorStyle === "boxed";
  const voiceOver: React.CSSProperties = !page.narrator
    ? {}
    : boxed
      ? { WebkitTextStroke: undefined, textShadow: undefined, fontWeight: 700 }
      : { fontStyle: "italic" };
  const words = (
    <>
      {page.tokens.map((t, i) => {
        const active = ms >= t.fromMs && ms < t.toMs;
        const word = t.text.trimStart();
        return (
          <React.Fragment key={i}>
            {i > 0 ? " " : null}
            <span
              style={{
                display: "inline-block",
                color: active ? (style.highlight ?? SUBTITLE.highlight) : undefined,
                transform: active ? `translateY(${(-fontSize * 0.1).toFixed(1)}px) scale(1.05)` : undefined,
              }}
            >
              {word}
            </span>
          </React.Fragment>
        );
      })}
    </>
  );
  return (
    <div
      style={{
        position: "absolute",
        left: safe.x,
        width: safe.w,
        top: cy,
        transform: `translateY(-50%) scale(${pop.toFixed(3)})`,
        textAlign: "center",
        direction,
        fontFamily: style.fontFamily,
        fontWeight: 800,
        fontSize,
        lineHeight: SUBTITLE.lineHeight,
        color: style.color ?? SUBTITLE.fill,
        WebkitTextStroke: `${Math.round(fontSize * 0.2)}px ${outline}`,
        paintOrder: "stroke fill",
        whiteSpace: "pre-wrap",
        textShadow: `0 ${Math.round(fontSize * 0.08)}px 0 ${outline}`,
        ...voiceOver,
      }}
    >
      {boxed ? (
        <span
          style={{
            display: "inline-block",
            background: SUBTITLE.box,
            borderRadius: fontSize * 0.3,
            padding: `${fontSize * 0.12}px ${fontSize * 0.36}px`,
            boxShadow: `0 ${Math.round(fontSize * 0.08)}px 0 ${outline}`,
          }}
        >
          {words}
        </span>
      ) : (
        words
      )}
    </div>
  );
};

/**
 * Film subtitles: the whole line at once, centred at `y` (not clamped to the social safe area, so
 * it can sit on a letterbox bar), off-white with a soft shadow. Voice-over is italic.
 */
const PlainSubtitle: React.FC<{ text: string; italic?: boolean; y: number; fontSize: number; width: number; height: number; fontFamily: string; direction: "ltr" | "rtl" }> = ({ text, italic, y, fontSize, width, height, fontFamily, direction }) => (
  <div
    style={{
      position: "absolute",
      left: width * 0.12,
      width: width * 0.76,
      top: y * height,
      transform: "translateY(-50%)",
      textAlign: "center",
      direction,
      fontFamily,
      fontWeight: 500,
      fontStyle: italic ? "italic" : undefined,
      fontSize,
      lineHeight: 1.25,
      letterSpacing: "0.01em",
      color: "#f4f1ea",
      textShadow: `0 ${Math.max(1, Math.round(fontSize * 0.05))}px ${Math.round(fontSize * 0.25)}px rgba(0,0,0,0.85)`,
      whiteSpace: "pre-wrap",
    }}
  >
    {text}
  </div>
);

/** Look 2.0 colours for subtitles: cream words, the spoken one in amber. */
/** `wideY`: caption centre on 16:9, below the figures (they end by ~0.84). */
export const MODERN_SUBTITLE = { fill: "#F4EEE1", highlight: "#FFB000", wideY: 0.905 } as const;

/**
 * Look 2.0 subtitles: the page's words in Inter, cream, weight 650, a soft blurred shadow for contrast (no
 * stroke). The spoken word turns amber and gains a little weight; nothing moves or pops. Voice-over
 * stays upright (the narrator carries these videos, so italics would be most of the film).
 */
const ModernSubtitle: React.FC<{ page: CaptionPage; ms: number; y: number; fontSize: number; width: number; height: number; safeArea: SafeArea; fontFamily: string; direction: "ltr" | "rtl" }> = ({ page, ms, y, fontSize, width, height, safeArea, fontFamily, direction }) => {
  const safe = safeRect(safeArea, width, height);
  // Landscape: the 9:16 bottom margin (platform UI) doesn't apply, so the caption sits low, under the
  // pictures (owner 2026-12-06: it was cutting through the figures). Portrait keeps the safe area.
  const wide = width > height;
  const cy = wide ? clamp(MODERN_SUBTITLE.wideY * height, fontSize * 1.3, height - fontSize * 1.1) : clamp(y * height, safe.y + fontSize * 1.3, safe.y + safe.h - fontSize * 1.3);
  return (
    <div
      style={{
        position: "absolute",
        left: wide ? width * 0.08 : safe.x,
        width: wide ? width * 0.84 : safe.w,
        top: cy,
        transform: "translateY(-50%)",
        textAlign: "center",
        direction,
        fontFamily,
        fontWeight: 600,
        fontSize,
        lineHeight: 1.2,
        letterSpacing: "-0.01em",
        color: MODERN_SUBTITLE.fill,
        textShadow: `0 ${Math.round(fontSize * 0.04)}px ${Math.round(fontSize * 0.36)}px rgba(0,0,0,0.75), 0 0 ${Math.max(1, Math.round(fontSize * 0.04))}px rgba(0,0,0,0.6)`,
        whiteSpace: "pre-wrap",
      }}
    >
      {page.tokens.map((t, i) => {
        const active = ms >= t.fromMs && ms < t.toMs;
        return (
          <React.Fragment key={i}>
            {i > 0 ? " " : null}
            <span style={active ? { color: MODERN_SUBTITLE.highlight, fontWeight: 700 } : undefined}>{t.text.trimStart()}</span>
          </React.Fragment>
        );
      })}
    </div>
  );
};

/** The whole spoken line `page` belongs to (film subtitles don't page through a line). */
const lineText = (pages: readonly CaptionPage[], page: CaptionPage): string => {
  let i = pages.indexOf(page);
  while (i > 0 && !pages[i]!.lineStart) i--;
  const words: string[] = [];
  for (let j = i; j < pages.length && (j === i || !pages[j]!.lineStart); j++) words.push(...pages[j]!.tokens.map((t) => t.text.trim()));
  return words.join(" ");
};
