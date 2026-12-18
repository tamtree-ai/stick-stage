/**
 * What a figure pack is built against (`ENGINE_API`): the props every drawer gets and the helpers it
 * may import from `@stickstage/pack`. A pack never bundles React or engine code; the pack build
 * maps `react` and `@stickstage/pack` onto `globalThis.__STICKSTAGE_PACK_HOST__`, which the loader
 * sets before importing the pack. Change anything here in a way old packs would misread → bump
 * `ENGINE_API`.
 */
import React from "react";
import { bump, easeInOutSine, easeOutBack, easeOutCubic } from "../../lib/easing";
import { clamp, f2, lerp } from "../../lib/math";
import { noise, rand, randRange } from "../../lib/seed";
import { Arrow, lin, numText, pathOf, phase, ticks, Txt } from "../draw/common";
import { resolveColor, type VizTheme } from "../theme";
import { ENGINE_API } from "./contract";

/** A pack drawer's props: params, its box in px (origin top-left), the moment and the look. Frame-pure. */
export type PackDrawProps<P = Record<string, unknown>> = {
  /** Params after the kind's JSON Schema (defaults applied), states and cues merged. */
  p: P;
  w: number;
  h: number;
  theme: VizTheme;
  /** Reveal progress 0…1. */
  reveal: number;
  /** Seconds since the figure appeared. */
  t: number;
  /** Frame px per px of the 1080-wide reference: scale strokes and sizes by it. */
  unit: number;
  /** The figure's caption-size font (px). */
  fs: number;
  /** The figure's id (unique in the scene: prefix SVG ids with it). */
  id: string;
  frame: number;
  fps: number;
  fontFamily?: string;
};

export type PackDrawer = React.FC<PackDrawProps>;

/** A pack module's default export. */
export type PackModule = { engineApi: number; kinds: Record<string, PackDrawer> };

/** The helpers `@stickstage/pack` gives a pack (engineApi 1). */
export const packLib = {
  Txt,
  Arrow,
  lin,
  phase,
  pathOf,
  ticks,
  numText,
  clamp,
  lerp,
  f2,
  rand,
  randRange,
  noise,
  easeOutCubic,
  easeInOutSine,
  easeOutBack,
  bump,
  resolveColor,
};
export type PackLib = typeof packLib;

export type PackHost = { engineApi: number; React: typeof React; lib: PackLib };

export const PACK_HOST_GLOBAL = "__STICKSTAGE_PACK_HOST__";

export const packHost = (): PackHost => ({ engineApi: ENGINE_API, React, lib: packLib });
