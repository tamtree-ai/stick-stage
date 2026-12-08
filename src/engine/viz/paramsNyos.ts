/** Params for the Lake Nyos short (series 009): `lake`, a crater lake above a village (valley) or cut open (section). */
import { z } from "zod";
import { text } from "./paramsBase";

export const LakeParams = z.strictObject({
  /** `valley`: night side view, the crater lake high up and a village down the slope. `section`: the lake cut open. */
  view: z.enum(["valley", "section"]).default("valley"),
  /** 0…1: share of village windows still lit (seeded order). Tween 1 → 0 and they go out one by one. */
  lights: z.number().min(0).max(1).default(1),
  /** 0…1: bubbles seeping up from the magma into the deep water (section). */
  seep: z.number().min(0).max(1).default(0),
  /** 0…1: how full the dark, gas-laden bottom layer is (section). */
  gas: z.number().min(0).max(1).default(0),
  /** 0…1: arrows pressing down from the water above (section). */
  press: z.number().min(0).max(1).default(0),
  /** 0…1: the overturn. The bottom layer lurches up and its fizz races to the surface (section). */
  tip: z.number().min(0).max(1).default(0),
  /** 0…1: the fountain over the lake (both views). */
  fountain: z.number().min(0).max(1).default(0),
  /** Label beside the fountain, shown once `fountain` > 0.5. */
  fountainLabel: text.optional(),
  /** 0…1: the heavy cloud spills over the rim and pours down the slope; windows it covers go dark (valley). */
  cloud: z.number().min(0).max(1).default(0),
  /** 0…1: a distance ruler along the valley floor (valley). */
  ruler: z.number().min(0).max(1).default(0),
  /** Label at the ruler's end, shown once `ruler` > 0.6. */
  rulerLabel: text.optional(),
  /** 0…1: the degassing pipe grows up from the deep water, with a small steady fountain (section). */
  pipe: z.number().min(0).max(1).default(0),
  /** 0…1: a big pale moon over the crater (valley), so the night sky is a picture, not an empty wash. */
  moon: z.number().min(0).max(1).default(0),
  /** 0…1: a faint mist drifting on the lake (valley): something is wrong before anything happens. */
  mist: z.number().min(0).max(1).default(0),
  /** 0…1: the lake glows a sick green-white (valley); tween it on "this lake". */
  glow: z.number().min(0).max(1).default(0),
  /** The lake's name, written over the sky above it (valley), e.g. "LAKE NYOS · CAMEROON". */
  name: text.optional(),
  /** Village house size (1 = small, far away). Raise it for a hook, where the frame must read at once. */
  houses: z.number().min(0.6).max(3).default(1),
  seed: z.string().min(1).max(40).default("nyos"),
});

export type LakeP = z.infer<typeof LakeParams>;
