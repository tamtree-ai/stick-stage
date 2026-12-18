/** Params for the Blood Falls short (series 011): `glacier`, Taylor Glacier's snout from the side. */
import { z } from "zod";

const unit01 = z.number().min(0).max(1);

export const GlacierParams = z.strictObject({
  /** 0…1: the stream from the outlet down the cliff face. Animated from frame 0 (the water is always moving). */
  flow: unit01.default(1),
  /** 0…1: the stain fanning out from the foot of the falls across the moraine and the frozen lake. */
  stain: unit01.default(1),
  /** 0…1: how far the red front has run down from the outlet (0: the stream is clear blue, 1: red to the bottom). */
  rust: unit01.default(1),
  /** 0…1: the glacier is cut open (a wipe from the left) to a cross-section: ice inside, bedrock below. */
  cut: unit01.default(0),
  /** 0…1: the brine channel inside the ice lights up, drawn from the lake up to the outlet. */
  channel: unit01.default(0),
  /** 0…1: the ancient brine lake under the glacier (cross-section only). */
  lake: unit01.default(0),
  /** 0…1: salt sparkles in the lake and the channel. */
  salt: unit01.default(0),
  /** 0…1: iron (grey dots drifting in the brine). */
  iron: unit01.default(0),
  /** 0…1: ice crystals try to form in the brine; they grow to the middle of the tween and dissolve by the end. */
  freeze: unit01.default(0),
  /** 0…1: a radar sled crossing the glacier top, its pulses going down into the ice. 0 hides it. */
  radar: unit01.default(0),
  /** 0…1: a magnifier over the foot of the falls with red algae dots blooming in it (the 1911 guess). */
  algae: unit01.default(0),
  /** 0…1: a 1911 man-hauled sledge with a flag on the frozen lake. */
  sledge: unit01.default(0),
  /** 0…1: an old-photo sepia wash over the whole figure. */
  sepia: unit01.default(0),
  /** 0…1: a thermometer at the right; its column drops as this rises, the reading shows at 1. */
  thermo: unit01.default(0),
  /** Thermometer reading text. */
  thermoLabel: z.string().max(12).default("−17°C"),
  /** 0…1: a drop of water falls beside the cliff and freezes solid on the way down. */
  drop: unit01.default(0),
  /** 0…1: a big "?" pulsing at the foot of the cliff. */
  ask: unit01.default(0),
  /** 0…1: a rusty-nail inset beside the outlet (what rust looks like). */
  nail: unit01.default(0),
  seed: z.string().min(1).max(40).default("taylor"),
});

export type GlacierP = z.infer<typeof GlacierParams>;
