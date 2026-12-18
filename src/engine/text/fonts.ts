/** Local font files (no network at render time). Latin stays on Montserrat. */

export type FontChoice = { family: string; file: string; direction: "ltr" | "rtl" };

export const FONT_STACK: { test: RegExp; family: string; file: string; direction: "ltr" | "rtl" }[] = [
  { test: /^(ar|fa|ur)\b/i, family: "Noto Sans Arabic", file: "fonts/NotoSansArabic-Regular.woff", direction: "rtl" },
  { test: /^he\b/i, family: "Noto Sans Hebrew", file: "fonts/NotoSansHebrew-Regular.woff", direction: "rtl" },
  { test: /^ja\b/i, family: "Noto Sans JP", file: "fonts/NotoSansJP-Regular.woff", direction: "ltr" },
  { test: /^(zh|yue)\b/i, family: "Noto Sans SC", file: "fonts/NotoSansSC-Regular.woff", direction: "ltr" },
  { test: /^ko\b/i, family: "Noto Sans KR", file: "fonts/NotoSansKR-Regular.woff", direction: "ltr" },
  { test: /^hi\b/i, family: "Noto Sans Devanagari", file: "fonts/NotoSansDevanagari-Regular.woff", direction: "ltr" },
  { test: /^(si|ta)\b/i, family: "Noto Sans Sinhala", file: "fonts/NotoSansSinhala-Regular.woff", direction: "ltr" },
];

export const LATIN_FONT: FontChoice = { family: "Montserrat", file: "fonts/Montserrat-Variable.ttf", direction: "ltr" };

export const fontFor = (language: string | undefined): FontChoice => {
  const lang = language ?? "en";
  const hit = FONT_STACK.find((f) => f.test.test(lang));
  return hit ? { family: hit.family, file: hit.file, direction: hit.direction } : LATIN_FONT;
};

/**
 * Fallbacks after the text font, for science captions: Greek letters and ħ from Noto Sans, maths
 * symbols (∫ ∑ ≈ ∝ √ …) from Noto Sans Math. Both OFL, local files.
 */
export const SYMBOL_FALLBACKS: readonly { family: string; file: string; weight?: string }[] = [
  { family: "StickStage Greek", file: "fonts/NotoSans-Variable.ttf", weight: "100 900" },
  { family: "StickStage Math", file: "fonts/NotoSansMath-Regular.ttf" },
];

/** A CSS / SVG `font-family` value: the family, then the symbol fallbacks. */
export const withSymbolFallbacks = (family: string): string => [family, ...SYMBOL_FALLBACKS.map((f) => f.family)].map((f) => `"${f}"`).join(", ");

/**
 * Skit lettering for titles, cards and figure labels.
 * `hand`: Kalam Bold (OFL), hand-lettered to sit with drawn stick figures (subtitles stay on the text font).
 * `modern`: Look 2.0 (2026-12). Every text voice has one job and nothing carries an outline:
 * Fraunces titles, Bricolage Grotesque display text (cards, figure labels), Inter subtitles, IBM Plex
 * Mono numbers, Kalam only for hand annotations. See `MODERN_FONTS`. Owner 2026-12-06: subtitles are a
 * plain reading face, never a display face.
 */
export const LETTERINGS = ["sans", "hand", "modern"] as const;
export type Lettering = (typeof LETTERINGS)[number];
export const HAND_FONT = { family: "StickStage Hand", file: "fonts/Kalam-Bold.ttf", weight: "100 900" } as const;

/** Look 2.0 faces (all OFL, local files). Fraunces has an italic file for the key word in a title. */
export const MODERN_FONTS = {
  title: { family: "StickStage Title", file: "fonts/Fraunces-Variable.ttf", italic: "fonts/Fraunces-Italic-Variable.ttf", weight: "100 900" },
  display: { family: "StickStage Display", file: "fonts/BricolageGrotesque-Variable.ttf", weight: "200 800" },
  digits: { family: "StickStage Digits", file: "fonts/IBMPlexMono-SemiBold.ttf", weight: "600" },
  /** Subtitles only: Inter, a quiet reading face. */
  text: { family: "StickStage Reading", file: "fonts/Inter-Variable.ttf", weight: "100 900" },
} as const;

/**
 * Opt-in poster face for kinetic titles and the held frame-0 card (TLT narrated shorts, 2026-12-11: the owner
 * asked for a more solid title face than Fraunces). Big Shoulders Display (OFL), a heavy condensed sans, at 900.
 * Only used where a skit asks for it (`headline` `face: "poster"`, `overlay.povFace: "poster"`); no default changes.
 */
export const POSTER_FONT = { family: "StickStage Poster", file: "fonts/BigShouldersDisplay-Variable.ttf", weight: "100 900" } as const;
export const posterFont = (base: string): string => `"${POSTER_FONT.family}", ${base}`;

/** A text voice under `lettering: "modern"`. */
export type TypeRole = "title" | "display" | "digits" | "hand" | "text";

/** The `font-family` for a Look 2.0 voice; glyphs a face lacks fall through to `base`. */
export const roleFont = (role: TypeRole, base: string): string =>
  `"${role === "hand" ? HAND_FONT.family : MODERN_FONTS[role].family}", ${base}`;

/** Fraunces' soft, slightly wonky cut (its SOFT and WONK axes), as in the D1 mock-ups. */
export const TITLE_VARIATION = '"SOFT" 100, "WONK" 1';

/** The title `font-family`: the lettering face first (glyphs it lacks fall through to `base`), or `base`. */
export const letteringFont = (lettering: Lettering | undefined, base: string): string =>
  lettering === "hand" ? `"${HAND_FONT.family}", ${base}` : lettering === "modern" ? roleFont("title", base) : base;
