/** First-pulsar layout for `pulsar` (series 013), shared by the drawer and the focus anchors. Pure maths. Fractions of the box. */

/** The array view: the ticking star, the chart strip, the antenna field's top, and the cast's ground line. */
export const PS = {
  star: { x: 0.5, y: 0.355 },
  chart: { y0: 0.405, y1: 0.505 },
  nickY: 0.53,
  stampY: 0.567,
  field: 0.6,
  ground: 0.87,
} as const;

/** Beams view: the spinning star, and the Earth the beam crosses. */
export const BM = { star: { x: 0.38, y: 0.42 }, earth: { x: 0.84, y: 0.42 } } as const;

/** Sky view: the first and the second source. */
export const SKYSRC = { a: { x: 0.34, y: 0.3 }, b: { x: 0.7, y: 0.45 } } as const;

/** Camera targets for `focus`. */
export const pulsarAnchors = (w: number, h: number) => ({
  star: { x: PS.star.x * w, y: PS.star.y * h },
  chart: { x: 0.5 * w, y: ((PS.chart.y0 + PS.chart.y1) / 2) * h },
  field: { x: 0.5 * w, y: 0.8 * h },
  first: { x: SKYSRC.a.x * w, y: SKYSRC.a.y * h },
  second: { x: SKYSRC.b.x * w, y: SKYSRC.b.y * h },
  core: { x: 0.5 * w, y: 0.42 * h },
  pulsar: { x: BM.star.x * w, y: BM.star.y * h },
  earth: { x: BM.earth.x * w, y: BM.earth.y * h },
  centre: { x: 0.46 * w, y: 0.45 * h },
  pen: { x: 0.8 * w, y: 0.32 * h },
  note: { x: 0.42 * w, y: 0.76 * h },
});
