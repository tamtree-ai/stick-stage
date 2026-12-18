/** Params for the Giant's Causeway short (series 012): `causeway`. */
import { z } from "zod";

const unit01 = z.number().min(0).max(1);

export const CausewayParams = z.strictObject({
  /**
   * Which picture fills the box:
   * `shore` (low over the hexagon columns stepping into the sea, a wave breaking on them),
   * `legend` (the shore at sunset with a giant silhouette laying the road),
   * `staffa` (the Scottish island: a cliff of standing columns with a cave, sea in front),
   * `map` (top-down: Northern Ireland, the sea, the Scottish isles),
   * `sheet` (top-down on a cooling lava sheet that cracks into hexagons),
   * `section` (side cross-section of the lava cracking downward into columns).
   */
  view: z.enum(["shore", "legend", "staffa", "map", "sheet", "section"]).default("shore"),
  /** 0…1: the size of the breaking wave and its spray (shore/staffa; the wave is animated from frame 0). */
  wave: unit01.default(1),
  /** 0…1: the giant appears (legend). */
  giant: unit01.default(0),
  /** 0…1: the giant's road of columns runs out to the horizon (legend). */
  lay: unit01.default(0),
  /** 0…1: map: the dotted crossing from the Causeway to Staffa draws. */
  route: unit01.default(0),
  /** 0…1: map: the pins (Causeway, Staffa) pop in. */
  pins: unit01.default(0),
  /** 0…1: map: night falls and a glowing rift opens. */
  rift: unit01.default(0),
  /** 0…1: map: lava floods out across both lands. */
  lava: unit01.default(0),
  /** 0…1: sheet/section: the lava cools from orange glow to dark grey. */
  cool: unit01.default(0),
  /** 0…1: sheet: the crack network grows to a full honeycomb. */
  crack: unit01.default(0),
  /** 0…1: sheet: a drying-mud panel slides up at the bottom, cracking in step. */
  mud: unit01.default(0),
  /** 0…1: section: the cracks creep down through the slab. */
  section: unit01.default(0),
  /** 0…1: a big "?" pulsing over the gap (map). */
  ask: unit01.default(0),
  seed: z.string().min(1).max(40).default("antrim"),
});

export type CausewayP = z.infer<typeof CausewayParams>;
