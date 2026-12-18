/**
 * `@stickstage/pack`: what a figure pack's source imports. Type-checks against the engine; at build
 * time (`pnpm packs build`) the import is replaced by the host's copy, so a pack carries none of this
 * code and draws with exactly the helpers of the engine that renders it. Keep in step with `packLib`.
 */
import { packLib } from "./host";

export { ENGINE_API } from "./contract";
export type { PackDrawProps, PackDrawer, PackLib } from "./host";
export type { VizTheme } from "../theme";

export const {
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
} = packLib;
