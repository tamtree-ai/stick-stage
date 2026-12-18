/** Taylor Glacier layout for `glacier` (series 011), shared by the drawer and the focus anchors. Pure maths, no React. Fractions of the box. */

/** Glacier top (back edge), cliff top, cliff foot, moraine foot, the frozen lake's near edge (the cast's ground line). */
export const GL = { top: 0.165, lip: 0.215, foot: 0.5, moraine: 0.585, ground: 0.645 } as const;
/** Where the brine leaves the ice, and where the falls hit the moraine. */
export const OUTLET = { x: 0.66, y: 0.35 } as const;
export const FALLS_FOOT = { x: 0.67, y: GL.foot } as const;
/** The brine lake under the glacier (cross-section): an ellipse. */
export const LAKE = { cx: 0.7, cy: 0.575, rx: 0.3, ry: 0.05 } as const;
/** The channel inside the ice, from the lake's roof up to the outlet: a cubic Bézier. */
export const CHANNEL = [
  { x: 0.5, y: 0.535 },
  { x: 0.36, y: 0.44 },
  { x: 0.6, y: 0.43 },
  { x: OUTLET.x, y: OUTLET.y },
] as const;

/** A point at `u` (0…1) along the channel. */
export const channelAt = (u: number) => {
  const [a, b, c, d] = CHANNEL;
  const v = 1 - u;
  const k = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u] as const;
  return { x: k[0] * a.x + k[1] * b.x + k[2] * c.x + k[3] * d.x, y: k[0] * a.y + k[1] * b.y + k[2] * c.y + k[3] * d.y };
};

/** Camera targets for `focus`: the outlet, the cliff face, the foot of the falls, the channel, the lake, the glacier top, the whole scene. */
export const glacierAnchors = (w: number, h: number) => {
  const mid = channelAt(0.5);
  return {
    outlet: { x: OUTLET.x * w, y: OUTLET.y * h },
    cliff: { x: 0.55 * w, y: 0.36 * h },
    base: { x: FALLS_FOOT.x * w, y: (GL.foot + 0.04) * h },
    channel: { x: mid.x * w, y: mid.y * h },
    lake: { x: LAKE.cx * w, y: LAKE.cy * h },
    top: { x: 0.5 * w, y: GL.top * h },
    field: { x: 0.5 * w, y: 0.5 * h },
  };
};
