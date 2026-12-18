/** VizLab pages for the number-lock kinds (series 007 Prime Locks). */
import type { FigureCue } from "../../engine/viz/schema";
import type { VizPage } from "./vizPages";

const LEFT = { x: 0.27, y: 0.285, w: 0.42, h: 0.2 };
const RIGHT = { x: 0.73, y: 0.285, w: 0.42, h: 0.2 };
const cue = (at: number, c: Record<string, unknown>) => ({ at, cue: c as FigureCue });

export const PRIME_PAGES: VizPage[] = [
  {
    note: "modclock: a 33-hour clock locks 4 to 31; then the rhythm of the powers of 2 shows; then the 617-digit wall",
    figures: [{ id: "mc", kind: "modclock", at: LEFT, params: { hours: 33, marks: [{ at: 4, color: "highlight", label: "message" }] } }],
    cues: [
      cue(10, { do: "set", id: "mc", params: { hand: 64, trail: 64, center: "4×4×4 = 64", marks: [{ at: 4 }, { at: 31, color: "myth", label: "locked" }] }, durationMs: 1800 }),
      cue(70, { do: "set", id: "mc", params: { rhythm: 1, trail: 0 }, durationMs: 1500 }),
      cue(115, { do: "set", id: "mc", params: { wall: 1 }, durationMs: 900 }),
    ],
  },
  {
    note: "factor: guessing the primes of 8,633 (flat warmer/colder meter); padlock of digits resolves into primes",
    figures: [
      { id: "fa", kind: "factor", at: LEFT, params: { n: 8633, tries: 0 } },
      { id: "pl", kind: "padlock", at: RIGHT, params: { open: 0 } },
    ],
    cues: [cue(10, { do: "set", id: "fa", params: { tries: 24 }, durationMs: 3500 }), cue(40, { do: "set", id: "pl", params: { rattle: 1 }, durationMs: 600 }), cue(80, { do: "set", id: "pl", params: { primes: 1, open: 1 }, durationMs: 1200 })],
  },
  {
    note: "primes: the sieve to 100, then the prime-counting staircase zooming out under the smooth curve",
    figures: [
      { id: "sv", kind: "primes", at: LEFT, params: { mode: "sieve", fill: 0 } },
      { id: "st", kind: "primes", at: RIGHT, params: { mode: "stairs", x: 50 } },
    ],
    cues: [cue(10, { do: "set", id: "sv", params: { fill: 1 }, durationMs: 2500 }), cue(30, { do: "set", id: "st", params: { x: 100000 }, durationMs: 3500 })],
  },
  {
    note: "lattice: find the nearest lamp post, then tilt into depth, fan out, fog; factor bricks; sudoku checks",
    figures: [
      { id: "la", kind: "lattice", at: LEFT, params: { find: 0 } },
      { id: "su", kind: "sudoku", at: { x: 0.62, y: 0.285, w: 0.2, h: 0.2 }, params: { fill: 1 } },
      { id: "br", kind: "factor", at: { x: 0.86, y: 0.285, w: 0.2, h: 0.2 }, params: { mode: "bricks", n: 91 } },
    ],
    cues: [
      cue(5, { do: "set", id: "la", params: { find: 1 }, durationMs: 1000 }),
      cue(40, { do: "set", id: "la", params: { tilt: 1, fan: 1, fog: 1, find: 0, dims: "500 directions" }, durationMs: 2000 }),
      cue(100, { do: "set", id: "la", params: { find: 1 }, durationMs: 900 }),
      cue(20, { do: "set", id: "su", params: { check: 1 }, durationMs: 2500 }),
      cue(30, { do: "set", id: "br", params: { split: 1 }, durationMs: 900 }),
    ],
  },
  {
    note: "calendar flips through the rumour week; fishing casts until a prime; city zooms to a dark street; doors open on either side of factoring",
    figures: [
      { id: "cal", kind: "calendar", at: LEFT, params: { days: [{ day: "SUN", date: "29", month: "NOV", note: "rumour" }, { day: "MON", date: "30", month: "NOV", note: "4 papers" }, { day: "SAT", date: "5", month: "DEC", note: "something else", color: "myth" }], at: 0 } },
      { id: "fish", kind: "fishing", at: RIGHT, params: { casts: 0, prime: 3 } },
    ],
    cues: [cue(10, { do: "set", id: "cal", params: { at: 2 }, durationMs: 3000 }), cue(10, { do: "set", id: "fish", params: { casts: 3 }, durationMs: 4000 })],
  },
  {
    note: "city: counts per district, then zoom into one dark street; doors: P = NP / P ≠ NP with factoring between",
    figures: [
      { id: "city", kind: "city", at: LEFT, params: { zoom: 0 } },
      { id: "doors", kind: "doors", at: RIGHT, params: { leftBehind: "every lock opens", rightBehind: "hard stays hard" } },
    ],
    cues: [cue(40, { do: "set", id: "city", params: { zoom: 1 }, durationMs: 2000 }), cue(20, { do: "set", id: "doors", params: { middle: 1 }, durationMs: 800 }), cue(70, { do: "set", id: "doors", params: { open: -1 }, durationMs: 900 }), cue(110, { do: "set", id: "doors", params: { open: 1 }, durationMs: 900 })],
  },
];
