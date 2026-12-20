import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";
import { FONT_STACK, HAND_FONT, MODERN_FONTS, POSTER_FONT, SYMBOL_FALLBACKS, withSymbolFallbacks } from "../engine/text/fonts";

/** Montserrat (OFL, `public/fonts/`), bundled locally so renders never fetch fonts. */
const TEXT_FAMILY = "StickStage Sans";
/** The text font, then Greek and maths fallbacks: a `font-family` value. */
export const TEXT_FONT = withSymbolFallbacks(TEXT_FAMILY);

const load = (family: string, file: string, weight?: string, style?: "italic") =>
  loadFont({ family, url: staticFile(file), ...(weight ? { weight } : {}), ...(style ? { style } : {}) }).catch((err) => {
    throw new Error(`Could not load ${family} (${file}): ${String(err)}`);
  });

load(TEXT_FAMILY, "fonts/Montserrat-Variable.ttf", "100 900");
for (const font of SYMBOL_FALLBACKS) load(font.family, font.file, font.weight);
for (const font of FONT_STACK) load(font.family, font.file);
load(HAND_FONT.family, HAND_FONT.file, HAND_FONT.weight);
// Look 2.0 (`lettering: "modern"`): Fraunces titles (+ italic), Bricolage display, Inter subtitles, Plex Mono numbers.
for (const font of Object.values(MODERN_FONTS)) load(font.family, font.file, font.weight);
load(MODERN_FONTS.title.family, MODERN_FONTS.title.italic, MODERN_FONTS.title.weight, "italic");
// Opt-in poster titles (`headline` face "poster", `overlay.povFace`).
load(POSTER_FONT.family, POSTER_FONT.file, POSTER_FONT.weight);

// The Catch's night-shift fonts (OFL, `public/fonts/`), named by `CATCH_FONTS`.
load("Catch Display", "fonts/BricolageGrotesque-Variable.ttf", "200 800");
load("Catch Numbers", "fonts/BigShouldersDisplay-Variable.ttf", "100 900");
load("Catch Mono", "fonts/IBMPlexMono-SemiBold.ttf", "600");

// Brand fonts for client shorts (`brand.font`), OFL, `public/fonts/`.
load("Jost", "fonts/Jost-Variable.ttf", "100 900");
