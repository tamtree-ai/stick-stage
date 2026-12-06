/** VizLab pages: every v1 figure primitive with its cues, in the band above the cast's heads. */
import type { FigureCue, FigureInput } from "../../engine";

export type VizPage = {
  note: string;
  figures: FigureInput[];
  cues: { at: number; cue: FigureCue }[];
  /** The set this page is shown on (default: the lab's). */
  set?: string;
};

export const PAGE_FRAMES = 150;

/** The band above the cast's heads (9:16, figure height ≤ 720 px). */
const BAND = { x: 0.5, y: 0.285, w: 0.88, h: 0.22 };
const LEFT = { x: 0.27, y: 0.285, w: 0.42, h: 0.2 };
const RIGHT = { x: 0.73, y: 0.285, w: 0.42, h: 0.2 };

import { PRIME_PAGES } from "./vizPagesPrimes";

const cue = (at: number, c: Record<string, unknown>) => ({ at, cue: c as FigureCue });

export const VIZ_TEX = [
  "a = \\frac{F}{m} = \\frac{\\class{t-m1}{m}\\,g}{\\class{t-m2}{m}} = \\class{t-g}{g}",
  "E = \\class{t-mass}{m}\\class{t-c}{c^2}",
];

export const PAGES: VizPage[] = [
  {
    note: "plot draws on, a marker rides it",
    figures: [
      {
        id: "fall",
        kind: "plot",
        at: BAND,
        label: "Distance fallen",
        params: {
          x: [0, 3],
          y: [0, 45],
          xLabel: "t (s)",
          yLabel: "d (m)",
          vars: { t: 0 },
          series: [{ fn: "0.5*9.8*x^2", label: "d = ½gt²", labelAt: 0.7 }],
          markers: [{ x: "t", guides: true }],
        },
      },
    ],
    cues: [cue(40, { do: "set", id: "fall", params: { vars: { t: 3 } }, durationMs: 3000 })],
  },
  {
    note: "vectors tip to tail · a callout",
    figures: [
      {
        id: "forces",
        kind: "vector",
        at: LEFT,
        label: "Forces add",
        params: {
          x: [-1, 4],
          y: [-3, 1],
          vectors: [
            { v: [3, 0], label: "push" },
            { v: [0, -2], label: "weight" },
          ],
          sum: { label: "net" },
        },
      },
      {
        id: "comp",
        kind: "vector",
        at: RIGHT,
        label: "Components",
        params: {
          x: [-1, 4],
          y: [-1, 4],
          vectors: [{ v: [3, 2.5], components: true, label: "v" }],
        },
      },
    ],
    cues: [],
  },
  {
    note: "two waves and their sum",
    figures: [
      {
        id: "sum",
        kind: "wave",
        at: BAND,
        label: "Two waves add up",
        params: {
          mode: "sum",
          components: [
            { amp: 0.8, wavelength: 2, period: 1.6 },
            { amp: 0.6, wavelength: 1.4, period: 1.1 },
          ],
        },
      },
    ],
    cues: [],
  },
  {
    note: "a standing wave · a wave packet",
    figures: [
      {
        id: "standing",
        kind: "wave",
        at: LEFT,
        label: "Standing",
        params: { mode: "standing", components: [{ amp: 0.9, wavelength: 3, period: 1.4 }] },
      },
      {
        id: "packet",
        kind: "wave",
        at: RIGHT,
        label: "Packet",
        params: {
          mode: "packet",
          components: [{ amp: 1.6, wavelength: 0.5, period: 0.6 }],
          packetWidth: 0.5,
        },
      },
    ],
    cues: [],
  },
  {
    note: "Kepler orbit e=0.6, equal-time sectors, a callout to perihelion",
    figures: [
      {
        id: "orbit",
        kind: "orbit",
        at: BAND,
        label: "Equal areas, equal times",
        params: { e: 0.6, period: 4, sweep: 4, highlight: "perihelion", velocity: true },
      },
      {
        id: "fast",
        kind: "callout",
        hidden: true,
        layer: "front",
        at: { x: 0.24, y: 0.14, w: 0.34, h: 0.04 },
        params: { text: "speeds up here", target: "orbit.perihelion" },
      },
    ],
    cues: [cue(60, { do: "show", id: "fast" })],
  },
  {
    note: "powers-of-ten scale with a moving pointer",
    figures: [
      {
        id: "scale",
        kind: "scale",
        at: { x: 0.5, y: 0.3, w: 0.9, h: 0.14 },
        label: "Sizes, in metres",
        params: {
          min: -15,
          max: 21,
          step: 3,
          marks: [
            { value: -15, label: "proton" },
            { value: 0, label: "you" },
            { value: 7, label: "Earth" },
            { value: 21, label: "galaxy" },
          ],
          pointer: -15,
          pointerLabel: "here",
        },
      },
    ],
    cues: [cue(40, { do: "set", id: "scale", params: { pointer: 21 }, durationMs: 3200 })],
  },
  {
    note: "a charged gas bouncing in a box · 1000 dice rolled",
    figures: [
      {
        id: "gas",
        kind: "particles",
        at: LEFT,
        tag: "cartoon model",
        params: { count: 24, speed: 0.5, charged: true, colors: ["a1", "a2"], trail: 0.3 },
      },
      {
        id: "dice",
        kind: "histogram",
        at: RIGHT,
        label: "Fair die",
        params: { source: "dice", n: 0 },
      },
    ],
    cues: [cue(30, { do: "set", id: "dice", params: { n: 1000 }, durationMs: 4000 })],
  },
  {
    note: "myth → truth with a strike",
    figures: [
      {
        id: "drop",
        kind: "plot",
        at: BAND,
        params: { x: [0, 2], y: [0, 20], xLabel: "t (s)", yLabel: "d (m)" },
        state: "myth",
        states: {
          myth: {
            label: "Heavy falls faster",
            series: [
              { fn: "0.5*14*x^2", color: "myth", label: "heavy" },
              { fn: "0.5*5*x^2", color: "a1", label: "light", labelAt: 0.95 },
            ],
          },
          truth: {
            label: "Same rate",
            series: [{ fn: "0.5*9.8*x^2", color: "truth", label: "both" }],
          },
        },
      },
    ],
    cues: [cue(50, { do: "state", id: "drop", state: "truth", style: "strike" })],
  },
  {
    note: "an equation built term by term, terms lit and cancelled",
    figures: [
      {
        id: "eq",
        kind: "equation",
        hidden: true,
        at: { x: 0.5, y: 0.28, w: 0.84, h: 0.14 },
        params: { tex: VIZ_TEX[0] },
      },
    ],
    cues: [
      cue(10, { do: "show", id: "eq" }),
      cue(70, { do: "set", id: "eq", params: { highlight: ["t-m1", "t-m2"] } }),
      cue(105, { do: "set", id: "eq", params: { strike: ["t-m1", "t-m2"], highlight: ["t-g"] } }),
    ],
  },
  {
    note: "a credited Webb image in an eyepiece, slow zoom",
    figures: [
      {
        id: "pillars",
        kind: "image",
        at: { x: 0.5, y: 0.27, w: 0.5, h: 0.28 },
        reveal: "fade",
        label: "Pillars of Creation",
        params: { image: "pillars-webb", frame: "eyepiece", to: { x: 0.45, y: 0.4, zoom: 1.5 } },
      },
    ],
    cues: [],
  },
  {
    note: "molecule turns, its mirror twin fades in, slides on top: two groups never line up",
    figures: [
      { id: "mol", kind: "molecule", at: BAND, params: { pair: true, twin: 0, spin: 30, label: "spearmint", twinLabel: "caraway" } },
    ],
    cues: [
      cue(20, { do: "set", id: "mol", params: { twin: 1 }, durationMs: 600 }),
      cue(60, { do: "set", id: "mol", params: { twinTurn: 180 }, durationMs: 1200 }),
      cue(100, { do: "set", id: "mol", params: { match: 1 }, durationMs: 900 }),
    ],
  },
  {
    note: "the Earth turns east, night side shaded; ice caps grow, then melt toward the equator",
    figures: [{ id: "earth", kind: "globe", at: LEFT, params: { lon: 20, spin: 30, arrow: 1, points: [{ lon: 44.4, lat: 32.5, label: "Babylon" }] } }],
    cues: [
      cue(40, { do: "set", id: "earth", params: { ice: 1 }, durationMs: 800 }),
      cue(90, { do: "set", id: "earth", params: { ice: 0.4, melt: 1 }, durationMs: 1200 }),
    ],
  },
  {
    note: "a 24-hour dial loses its last half hour; a 12-hour clock ticks to 23:59:60",
    figures: [
      { id: "day", kind: "clock", at: LEFT, params: { dial: 24, time: 0, wedge: { from: 23.5, to: 24, label: "missing", fill: 0 } } },
      { id: "leap", kind: "clock", at: RIGHT, params: { time: 23.98, seconds: true, digital: "23:59:59" } },
    ],
    cues: [
      cue(20, { do: "set", id: "day", params: { time: 23.5 }, durationMs: 1500 }),
      cue(70, { do: "set", id: "day", params: { wedge: { from: 23.5, to: 24, label: "missing", fill: 1 } }, durationMs: 600 }),
      cue(90, { do: "set", id: "leap", params: { digital: "23:59:60" } }),
    ],
  },
  {
    note: "a rudist grows one line a day (yearly bands), a lens shows day and night layers",
    figures: [
      { id: "clam", kind: "growth", at: LEFT, params: { lines: 0, total: 80, yearEvery: 20, tally: true } },
      { id: "coral", kind: "growth", at: RIGHT, params: { shape: "coral", lines: 80, total: 80, lens: 0, color: "a5" } },
    ],
    cues: [
      cue(10, { do: "set", id: "clam", params: { lines: 80 }, durationMs: 3000 }),
      cue(80, { do: "set", id: "coral", params: { lens: 1 }, durationMs: 700 }),
    ],
  },
  {
    note: "tides: the bulge runs ahead of the Moon, the brake shows, a laser goes and comes back, the Moon drifts out",
    figures: [{ id: "em", kind: "earthmoon", at: BAND, params: { distance: 0.6, bulge: 0, laser: 0 } }],
    cues: [
      cue(10, { do: "set", id: "em", params: { bulge: 1 }, durationMs: 700 }),
      cue(40, { do: "set", id: "em", params: { brake: 1 }, durationMs: 500 }),
      cue(70, { do: "set", id: "em", params: { laser: 1 }, durationMs: 1500 }),
      cue(120, { do: "set", id: "em", params: { distance: 0.85, ruler: "3.8 cm a year" }, durationMs: 900 }),
    ],
  },
  {
    note: "a molten young Earth cools: lava, then a dark crust with glowing cracks, then today's planet",
    figures: [{ id: "young", kind: "globe", at: LEFT, params: { lon: 0, spin: 25, molten: 1, night: 0.3 } }],
    cues: [cue(30, { do: "set", id: "young", params: { molten: 0.5 }, durationMs: 1500 }), cue(100, { do: "set", id: "young", params: { molten: 0 }, durationMs: 1500 })],
  },
  {
    note: "decay: 100 uranium atoms flip to lead, half every half-life, with a tally and a clock",
    figures: [{ id: "atoms", kind: "decay", at: RIGHT, params: { count: 100, elapsed: 0, perHalf: 4.5 } }],
    cues: [cue(20, { do: "set", id: "atoms", params: { elapsed: 1 }, durationMs: 1800 }), cue(90, { do: "set", id: "atoms", params: { elapsed: 3 }, durationMs: 1800 })],
  },
  {
    note: "deep time: 4.6 billion years with coloured eons, zooming to the last 6,000 years",
    figures: [{ id: "time", kind: "deeptime", at: BAND, params: { span: 9.66, bands: [{ from: 4.6e9, to: 4e9, label: "Hadean", color: "myth" }, { from: 4e9, to: 2.5e9, label: "Archean", color: "a2" }, { from: 2.5e9, to: 5.4e8, label: "Proterozoic", color: "a3" }, { from: 5.4e8, to: 0, label: "animals", color: "truth" }], marks: [{ ago: 4.4e9, label: "oldest crystal" }, { ago: 6000, label: "4004 BC", color: "a1" }] } }],
    cues: [cue(60, { do: "set", id: "time", params: { span: 3.9 }, durationMs: 3000 })],
  },
  {
    note: "an eclipse track slides west by three hours of spin",
    figures: [{ id: "track", kind: "map", at: BAND, params: { zoom: [-15, 20, 60, 50], points: [{ lon: 44.4, lat: 32.5, label: "Babylon" }], variant: "bold", bands: [{ points: [[30, 24], [44.4, 32.5], [51.7, 39.6], [60, 46]], label: "totality" }] } }],
    cues: [cue(40, { do: "set", id: "track", params: { bandShift: -48.8 }, durationMs: 2500 })],
  },
  ...PRIME_PAGES,
];
