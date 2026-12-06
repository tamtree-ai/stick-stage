/** Params for the number-lock kinds (series 007): `modclock`, `factor`, `lattice`, `primes`, `padlock`, `sudoku`, `calendar`, `fishing`, `city`, `doors`. */
import { z } from "zod";
import { color, text } from "./paramsBase";

export const ModClockParams = z.strictObject({
  /** Hours on the dial (12 = an ordinary clock; 33 = the toy lock). */
  hours: z.number().int().min(2).max(60).default(12),
  /** Where the hand points, in hours from the top. It may run past `hours`: tween it to sweep round and wrap. */
  hand: z.number().min(0).max(100000).default(0),
  /** Hours already swept show as a glowing trail behind the hand (0 hides it). */
  trail: z.number().min(0).max(100000).default(0),
  /** Numbers to ring on the dial (the message, the locked message). */
  marks: z.array(z.strictObject({ at: z.number().int().min(0).max(59), color: color.default("highlight"), label: text.optional() })).max(6).default([]),
  /** Big text in the middle ("× 4 × 4 × 4"), and a smaller line under it. */
  center: z.string().min(1).max(24).optional(),
  sub: text.optional(),
  /** 0…1: the hidden rhythm. The powers of `base` round the dial, joined in order: the pattern repeats. */
  rhythm: z.number().min(0).max(1).default(0),
  base: z.number().int().min(2).max(59).default(2),
  /** 0…1: the dial dissolves into a wall of digits (the real, 617-digit clock). */
  wall: z.number().min(0).max(1).default(0),
  /** The wall's caption. */
  wallLabel: text.default("617 digits"),
  seed: z.string().min(1).max(40).default("clock"),
});

export const FactorParams = z.strictObject({
  /** "search": guess primes in order until one divides `n`. "bricks": `n` splits into its prime factors. */
  mode: z.enum(["search", "bricks"]).default("search"),
  /** The number (8,633; bricks: 12, 91). */
  n: z.number().int().min(4).max(10000000).default(8633),
  /** search: how many primes have been tried (tween it; the factor lights when it is reached). */
  tries: z.number().min(0).max(400).default(0),
  /** search: the flat "warmer / colder" meter under the guesses. */
  meter: z.boolean().default(true),
  /** bricks: 0…1, the block splits into prime bricks. */
  split: z.number().min(0).max(1).default(0),
});

export const LatticeParams = z.strictObject({
  /** 0…1: the flat grid tilts into depth (a third direction). */
  tilt: z.number().min(0).max(1).default(0),
  /** 0…1: fog thickens; far posts fade and the nearest one is hard to pick. */
  fog: z.number().min(0).max(1).default(0),
  /** 0…1: more and more directions fan out from the centre ("hundreds of directions"). */
  fan: z.number().min(0).max(1).default(0),
  /** 0…1: the dropped point appears, then a line finds the nearest post. */
  find: z.number().min(0).max(1).default(0),
  /** Words for the direction count, shown with `fan` ("500 directions"). */
  dims: text.optional(),
  seed: z.string().min(1).max(40).default("lattice"),
});

export const PrimesParams = z.strictObject({
  /** "sieve": a 1…`upto` grid, multiples crossed out. "stairs": the prime-counting staircase over the smooth curve. */
  mode: z.enum(["sieve", "stairs"]).default("sieve"),
  /** sieve: the grid's last number (a 10-wide grid; 100 reads well). */
  upto: z.number().int().min(10).max(200).default(100),
  /** sieve: 0…1, the crossing-out runs prime by prime. */
  fill: z.number().min(0).max(1).default(1),
  /** stairs: how far the x axis reaches (tween it to zoom out: the steps blur into the curve). */
  x: z.number().min(10).max(100000).default(100),
  /** stairs: 0…1, the smooth curve draws on. */
  curve: z.number().min(0).max(1).default(1),
  /** stairs: the curve's label. */
  curveLabel: text.default("the smooth guess"),
});

export const PadlockParams = z.strictObject({
  /** 0 = shut, 1 = shackle up and open. */
  open: z.number().min(0).max(1).default(0),
  /** A short rattle on the shackle, 0…1 (tween 0 → 1). */
  rattle: z.number().min(0).max(1).default(0),
  /** 0…1: the body's digits resolve into primes 2, 3, 5, 7, 11… */
  primes: z.number().min(0).max(1).default(0),
  /** 0…1: the body is built of glowing digits (else a plain solid body). */
  digits: z.number().min(0).max(1).default(1),
  color: color.default("highlight"),
  seed: z.string().min(1).max(40).default("padlock"),
});

export const SudokuParams = z.strictObject({
  /** 0…1: the grid fills with numbers (0 = blank). */
  fill: z.number().min(0).max(1).default(1),
  /** 0…1: rows, then columns, then boxes tick green. */
  check: z.number().min(0).max(1).default(0),
  seed: z.string().min(1).max(40).default("sudoku"),
});

export const CalendarParams = z.strictObject({
  /** The days on the strip, in order ("SUN", "29", "NOV"); a note under a day appears once it is reached. */
  days: z.array(z.strictObject({ day: z.string().min(1).max(4), date: z.string().min(1).max(3), month: z.string().min(1).max(4).default(""), note: text.optional(), color: color.default("highlight") })).min(1).max(9),
  /** Which day is torn off to (tween it: the big page flips day by day). */
  at: z.number().min(0).max(8).default(0),
});

export const FishingParams = z.strictObject({
  /** Casts made (tween it: each whole number is one drop and pull). The cast numbered `prime` lands a prime. */
  casts: z.number().min(0).max(20).default(0),
  prime: z.number().int().min(1).max(20).default(4),
  /** Digits in the numbers fished up (shown as a long digit string). */
  digits: z.number().int().min(6).max(40).default(24),
  seed: z.string().min(1).max(40).default("sea"),
});

export const CityParams = z.strictObject({
  /** District counts across the skyline ("12,000"). */
  districts: z.array(text).min(2).max(6).default(["12,000", "8,400", "15,100", "9,800"]),
  /** 0…1: zoom into one street; the windows go dark and the asked house shows "?". */
  zoom: z.number().min(0).max(1).default(0),
  /** The house asked about. */
  house: text.default("No. 42"),
  seed: z.string().min(1).max(40).default("city"),
});

export const DoorsParams = z.strictObject({
  left: text.default("P = NP"),
  right: text.default("P ≠ NP"),
  /** What waits behind each door, shown as it opens. */
  leftBehind: text.optional(),
  rightBehind: text.optional(),
  /** −1…1: −1 opens the left door, 1 the right; 0 both shut. */
  open: z.number().min(-1).max(1).default(0),
  /** The lit corridor between the doors and its label (0…1). */
  middle: z.number().min(0).max(1).default(0),
  middleLabel: text.default("factoring"),
});

export type ModClockP = z.infer<typeof ModClockParams>;
export type FactorP = z.infer<typeof FactorParams>;
export type LatticeP = z.infer<typeof LatticeParams>;
export type PrimesP = z.infer<typeof PrimesParams>;
export type PadlockP = z.infer<typeof PadlockParams>;
export type SudokuP = z.infer<typeof SudokuParams>;
export type CalendarP = z.infer<typeof CalendarParams>;
export type FishingP = z.infer<typeof FishingParams>;
export type CityP = z.infer<typeof CityParams>;
export type DoorsP = z.infer<typeof DoorsParams>;
