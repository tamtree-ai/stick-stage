/** Look 2.0 grounds (`cipher-wash`): the ink-teal original and its chapter inks. */
import type { Palette } from "./palettes";

export const LOOK2_PALETTES: Record<string, Palette> = {
  /** Look 2.0 `cipher-wash` (ink-teal): accent amber, sky mint, detail cream digits; cream rim. */
  "explainer-cipher": { wallA: "#0B1D26", wallB: "#12313B", floor: "#0B1D26", accent: "#FFB000", shade: "#071318", sky: "#3DDC97", detail: "#F4EEE1", rim: "#F4EEE1" },
  /** Look 2.0 chapter grounds (series 007, owner 2026-12-06: one colour all over was dull). Same wash, other inks; `accent` leads the figures. */
  "explainer-cipher-ember": { wallA: "#1C0E14", wallB: "#2A121A", floor: "#1C0E14", accent: "#FF6B57", shade: "#10070B", sky: "#FFB000", detail: "#F4EEE1", rim: "#F4EEE1" },
  "explainer-cipher-forest": { wallA: "#08201A", wallB: "#0D3026", floor: "#08201A", accent: "#3DDC97", shade: "#04120E", sky: "#C9A7FF", detail: "#F4EEE1", rim: "#F4EEE1" },
  "explainer-cipher-ocean": { wallA: "#071A33", wallB: "#0B2545", floor: "#071A33", accent: "#6EC6FF", shade: "#040E1E", sky: "#3DDC97", detail: "#F4EEE1", rim: "#F4EEE1" },
  "explainer-cipher-plum": { wallA: "#1A0F2E", wallB: "#25163F", floor: "#1A0F2E", accent: "#C9A7FF", shade: "#0E0819", sky: "#FF6B57", detail: "#F4EEE1", rim: "#F4EEE1" },
};
