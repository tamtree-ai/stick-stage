import { z } from "zod";
import type { CalculateMetadataFunction } from "remotion";

/**
 * Props for `ShortFromFootage`: one short cut from a long video. Written by the Python side
 * (`packages/shorts`, `shorts props`) from analysis.json + shorts.json + framing.json.
 * Frames are at the source fps; `spans` tile the video part of the short exactly.
 */
const keySchema = z.object({ f: z.number(), x: z.number().min(0).max(1) });

export const spanSchema = z.object({
  from: z.number().int().min(0),
  frames: z.number().int().min(1),
  /** First source frame this span plays. */
  srcFrom: z.number().int().min(0),
  layout: z.enum(["single", "letterbox"]),
  /** Index into the short's segments (teaser, main, ...). A segment change is a jump cut. */
  segment: z.number().int().min(0),
  /** `single`: window centre over time (span-relative frames, 0..1 of source width). */
  keys: z.array(keySchema).optional(),
});
export type Span = z.infer<typeof spanSchema>;

const wordSchema = z.object({ text: z.string(), startMs: z.number(), endMs: z.number() });
const captionLineSchema = z.object({ startMs: z.number(), speaker: z.string().optional(), words: z.array(wordSchema) });

/**
 * Named colour palettes for the pop look: accent (highlights), ink (dark plates, text on cards),
 * paper (light cards, text on footage). A brand picks one with `palette`; its own `accent`, `ink`
 * or `paper` override single colours.
 */
export const PALETTES = {
  /** Burnt orange on deep navy and warm cream. First made for Poised for Exit (Nov 2026). */
  ember: { accent: "#EA5A0C", ink: "#0B1C24", paper: "#F2EBE0" },
} as const;
export type PaletteName = keyof typeof PALETTES;
const PALETTE_NAMES = Object.keys(PALETTES) as [PaletteName, ...PaletteName[]];
/** The palette used when a brand names none. */
export const DEFAULT_PALETTE: PaletteName = "ember";

export const brandSchema = z
  .object({
    /** The show or channel name on the bug and the end card. */
    name: z.string().optional(),
    accent: z.string().optional(),
    ink: z.string().optional(),
    paper: z.string().optional(),
    /** Pop look: accent used as text on dark (emphasis words, hot list items). Default `accent`. Set a lighter cut when the accent is too dark to read on ink. */
    accentText: z.string().optional(),
    /** Pop look: text set on accent fills (panel titles, ticks). Default `ink`. */
    onAccent: z.string().optional(),
    /** End-card call to action. */
    cta: z.string().optional(),
    /** Host name for the end card ("with …"), pop look only. */
    host: z.string().optional(),
    /** Pop look: a named palette from `PALETTES` (default `ember`). `accent`/`ink`/`paper` override it. */
    palette: z.enum(PALETTE_NAMES).optional(),
    /** Pop look: display font family for captions and cards (must be loaded in src/app/fonts.ts). Default Big Shoulders Display. */
    font: z.string().optional(),
    /** Pop look: how the show name is set on the bug. `last` puts the last word in the accent colour. Default `none`. */
    nameAccent: z.enum(["none", "last"]).optional(),
    /** `classic` (default) or `pop`: brand-coloured animated captions, cards and camera motion. */
    look: z.enum(["classic", "pop"]).optional(),
    /** Colour grade on the footage (not the overlays). */
    grade: z.enum(["warm", "crisp"]).optional(),
    /** Pop look: `plate` (default, solid card at 20% height) or `glass` (translucent banner near the top, clear of a talking head's face). */
    hookStyle: z.enum(["plate", "glass"]).optional(),
    /** Fade the bottom of the footage into the brand ink (hides burned-in lower thirds a crop cuts through). */
    bottomFade: z.boolean().optional(),
    /** Where faces sit in the 9:16 frame (fraction of height), so the picture-in-picture centres them. Default 0.32 (a close talking head); ~0.42 for a call grid. */
    faceY: z.number().min(0).max(1).optional(),
    /** Full panels switch in and out on a hard cut (footage jumps straight to the PiP window and back) instead of shrinking/fading. */
    panelCuts: z.boolean().optional(),
  })
  .default({});
export type Brand = z.infer<typeof brandSchema>;

const panelBase = { from: z.number().int().min(0), to: z.number().int().min(1) };
export const panelSchema = z.discriminatedUnion("kind", [
  /** A checklist: each item ticks in at its frame; the newest is in the accent. */
  z.object({ kind: z.literal("list"), ...panelBase, title: z.string(), /** Mark in each item's circle (default "!"; "✓" for good things). */ icon: z.string().optional(), items: z.array(z.object({ text: z.string(), at: z.number().int() })) }),
  /** Two bars: `a` grows long, `b` stays short. An optional verdict stamp lands at `verdictAt`. */
  z.object({
    kind: z.literal("versus"),
    ...panelBase,
    title: z.string(),
    /** `share`: bar length as a fraction of the full width (defaults: a 1, b a short stub). The longer bar is in the accent. */
    a: z.object({ label: z.string(), value: z.string().optional(), at: z.number().int(), share: z.number().min(0).max(1).optional() }),
    b: z.object({ label: z.string(), value: z.string().optional(), at: z.number().int(), share: z.number().min(0).max(1).optional() }),
    /** Money going out (tax, costs): bars are red and grow right to left. */
    negative: z.boolean().optional(),
    /** Which bar is the highlight (accent). Default: the longer one. Use "b" when the short bar is the good result. */
    win: z.enum(["a", "b"]).optional(),
    verdict: z.string().optional(),
    verdictAt: z.number().int().optional(),
  }),
  /** One big line that slams in over the footage. `*word*` is set in the accent. */
  z.object({ kind: z.literal("slam"), ...panelBase, text: z.string() }),
]);
export type Panel = z.infer<typeof panelSchema>;

export const shortSchema = z.object({
  id: z.string(),
  /** URL or `staticFile` path of the source video. */
  src: z.string(),
  fps: z.number().positive(),
  srcWidth: z.number().int(),
  srcHeight: z.number().int(),
  /** The 9:16 window as a fraction of source width. */
  window: z.number().min(0.05).max(1),
  videoFrames: z.number().int().min(1),
  durationInFrames: z.number().int().min(1),
  teaserFrames: z.number().int().min(0),
  titleFrames: z.number().int().min(0),
  spans: z.array(spanSchema).min(1),
  captions: z.array(captionLineSchema),
  title: z.string(),
  hook: z.string(),
  closing: z.string(),
  /** Words to stress (pop look): shown in the accent colour, with a camera bump when spoken. Digits always count. */
  emphasis: z.array(z.string()).optional(),
  /**
   * Quote cards (pop look, "trailer" shorts): a big paper card that replaces the captions over
   * blurred footage from `from` to `to` (output frames). `*word*` in `text` is set in the accent.
   * The last card stays up through the end and gains the call to action instead of an end card.
   */
  quotes: z
    .array(z.object({ from: z.number().int().min(0), to: z.number().int().min(1), text: z.string(), who: z.string().optional() }))
    .optional(),
  /**
   * Infographic panels (pop look), in output frames. `list` and `versus` fill the top of the frame
   * while the footage shrinks into a picture-in-picture window below; `slam` hits one big line over
   * the footage. Captions are hidden while a panel is up.
   */
  panels: z.array(panelSchema).optional(),
  brand: brandSchema,
});
export type ShortProps = z.infer<typeof shortSchema>;

/** Pop-look colours for a brand: its palette, with any single colours it sets on top. */
export const paletteColours = (b: Brand) => {
  const p = PALETTES[b.palette ?? DEFAULT_PALETTE];
  const accent = b.accent ?? p.accent;
  const ink = b.ink ?? p.ink;
  return { accent, ink, paper: b.paper ?? p.paper, accentText: b.accentText ?? accent, onAccent: b.onAccent ?? ink };
};

export const calculateShortMetadata: CalculateMetadataFunction<ShortProps> = ({ props }) => ({
  durationInFrames: props.durationInFrames,
  fps: props.fps,
  width: 1080,
  height: 1920,
});

/** Window centre at a span-relative frame: linear between keys, held at the ends. */
export const windowXAt = (keys: readonly { f: number; x: number }[], f: number): number => {
  if (!keys.length) return 0.5;
  if (f <= keys[0]!.f) return keys[0]!.x;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1]!;
    const b = keys[i]!;
    if (f <= b.f) return b.f === a.f ? b.x : a.x + ((b.x - a.x) * (f - a.f)) / (b.f - a.f);
  }
  return keys[keys.length - 1]!.x;
};
