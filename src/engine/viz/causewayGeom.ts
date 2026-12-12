/** Giant's Causeway layout for `causeway` (series 012), shared by the drawer and the focus anchors. Pure maths. Fractions of the box. */

/** Horizon line; the cast's ground line (Otto stands on the columns there); the shore view's projection. */
export const CW = { horizon: 0.24, ground: 0.7 } as const;

/** Ground-plane projection for the shore: X across (units), Z depth (1 near … 9 far). */
export const proj = (w: number, h: number) => {
  const fy = (1.06 - CW.horizon) * h; // Z = 1 lands just below the frame
  const fx = 0.52 * w;
  const cx = 0.36 * w;
  return {
    x: (X: number, Z: number) => cx + (X * fx) / Z,
    y: (elev: number, Z: number) => CW.horizon * h + ((1 - elev) * fy) / Z,
  };
};

/** Map view: the Causeway pin and the Staffa pin (fractions). */
export const MAP = { causeway: { x: 0.56, y: 0.67 }, staffa: { x: 0.66, y: 0.3 } } as const;

/** Camera targets for `focus`. */
export const causewayAnchors = (w: number, h: number) => ({
  wave: { x: 0.7 * w, y: 0.42 * h },
  pillars: { x: 0.36 * w, y: 0.62 * h },
  cliff: { x: 0.3 * w, y: 0.25 * h },
  ireland: { x: MAP.causeway.x * w, y: MAP.causeway.y * h },
  staffa: { x: MAP.staffa.x * w, y: MAP.staffa.y * h },
  gap: { x: 0.5 * w, y: 0.45 * h },
  centre: { x: 0.46 * w, y: 0.42 * h },
  front: { x: 0.46 * w, y: 0.45 * h },
  field: { x: 0.5 * w, y: 0.5 * h },
});
