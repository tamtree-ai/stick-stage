/** Params for the first-pulsar short (series 013): `pulsar`. */
import { z } from "zod";

const unit01 = z.number().min(0).max(1);
const tag = z.string().max(48);

export const PulsarParams = z.strictObject({
  /**
   * Which picture fills the box:
   * `array` (night: a magenta/indigo sky with the ticking star and its beams, a chart strip, the radio-antenna field
   *   at the foot of the frame; the frame-0 poster and the loop),
   * `chart` (close-up of the chart-recorder paper: the green trace spiking on each tick, the pen jumping),
   * `sky` (a star map: the first source ticking, then a `second` one elsewhere),
   * `collapse` (a giant star explodes and its core crushes to a tiny ball; `city` skyline for scale),
   * `spin` (a skater silhouette pulling in their arms beside the spinning ball),
   * `beams` (the spinning star's two beams sweep like a lighthouse; `earth` blinks as a beam crosses it).
   */
  view: z.enum(["array", "chart", "sky", "collapse", "spin", "beams"]).default("array"),
  /** Seconds between ticks (the first pulsar: 1.337 s). Every view that ticks uses it, from t = 0. */
  period: z.number().min(0.2).max(5).default(1.337),
  /** Seconds the chart paper stays still from t = 0 (array/chart), so the frame-0 poster's bracket stays put while the pen still jumps. */
  hold: z.number().min(0).max(10).default(0),
  /** 0…1: the two sweeping beams are drawn (array/beams). */
  beams: unit01.default(1),
  /** 0…1: the frame-0 poster tags (date stamp, the 1.3 s bracket, the LGM-1 tag, the "?" by the star). Held still. */
  poster: unit01.default(0),
  /** Poster tag: the date stamp under the chart. */
  stamp: tag.default(""),
  /** Poster tag: the bracket between two peaks on the trace. */
  gap: tag.default(""),
  /** Poster tag: the nickname beside the little green man. */
  nick: tag.default(""),
  /** 0…1: the little green man doodle grows big and waves (chart). */
  doodle: unit01.default(0),
  /** 0…1: a second source appears and ticks at its own rate (sky). */
  second: unit01.default(0),
  /** 0…1: a big "?" pulses (sky/array). */
  ask: unit01.default(0),
  /** 0…1: collapse: 0 a swollen red giant, ~0.35 the explosion, 1 a tiny bright core. */
  collapse: unit01.default(0),
  /** 0…1: a city skyline rises behind the core for scale (collapse). */
  city: unit01.default(0),
  /** 0…1: spin: the skater's arms come in and both spin faster. */
  spin: unit01.default(0),
  /** 0…1: a lighthouse silhouette for one beat (beams). */
  lighthouse: unit01.default(0),
  /** 0…1: a small Earth on the right that the beam crosses, with a blip strip under it (beams). */
  earth: unit01.default(0),
  seed: z.string().min(1).max(40).default("cp1919"),
});

export type PulsarP = z.infer<typeof PulsarParams>;
