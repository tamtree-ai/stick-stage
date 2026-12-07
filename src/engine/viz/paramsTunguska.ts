/** Params for the Tunguska pilot kinds (series 008): `taiga` (top-down blowdown) and `airburst` (side view). */
import { z } from "zod";
import { text } from "./paramsBase";

export const TaigaParams = z.strictObject({
  /** 0…1: how far the blast front has spread (1 = the whole frame flattened). Tween it. */
  blast: z.number().min(0).max(1).default(0),
  /** Radius, as a fraction of the half-diagonal, where trees stay upright (straight under the burst). */
  keep: z.number().min(0).max(0.4).default(0.09),
  /** 0…1: the upright trees at the centre lose their crowns (the "telegraph-pole forest"). */
  strip: z.number().min(0).max(1).default(0),
  /** 0…1: arrows on the fallen trunks, all pointing away from the centre. */
  arrows: z.number().min(0).max(1).default(0),
  /** Camera zoom into the centre (1 = whole forest). Tween it to follow the trunks inward. */
  zoom: z.number().min(1).max(6).default(1),
  /** Draw the bright shock ring at the blast front. */
  ring: z.boolean().default(true),
  /** 0…1: a bog over the centre; tween it down to drain it. */
  bog: z.number().min(0).max(1).default(0),
  /** 0…1: the old tree stump at the bottom of the drained bog. */
  stump: z.number().min(0).max(1).default(0),
  /** Trees drawn. */
  density: z.number().int().min(60).max(1400).default(300),
  /** Bend of the fall directions along this axis (°), the butterfly shape. 0 = purely radial. */
  axis: z.number().min(0).max(360).default(115),
  seed: z.string().min(1).max(40).default("tunguska"),
});

export const AirburstParams = z.strictObject({
  /** What stands on the ground: a forest (Tunguska) or a city with lit windows (Chelyabinsk). */
  ground: z.enum(["forest", "city"]).default("forest"),
  /** 0…1: the rock travels from the upper left to the burst point, trailing light. */
  drop: z.number().min(0).max(1).default(0),
  /** 0…1: the airburst flash grows and fades to a glow. */
  burst: z.number().min(0).max(1).default(0),
  /** 0…1: the blast front travels out and down; trees topple (or windows blow in) as it arrives. */
  wave: z.number().min(0).max(1).default(0),
  /** 0…1: arrows from the burst to the ground: straight down at the centre, slanted further out. */
  arrows: z.number().min(0).max(1).default(0),
  /** Burst point height above the ground, as a fraction of the box height. */
  height: z.number().min(0.2).max(0.8).default(0.55),
  /** Altitude label beside the dashed height line, shown once `burst` > 0.5. */
  label: text.optional(),
  /** Trees under the burst within this fraction of the width stay upright (stripped). */
  keep: z.number().min(0).max(0.3).default(0.1),
  seed: z.string().min(1).max(40).default("airburst"),
});

export type TaigaP = z.infer<typeof TaigaParams>;
export type AirburstP = z.infer<typeof AirburstParams>;
