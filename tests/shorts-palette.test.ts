import { describe, expect, it } from "vitest";
import { brandSchema, DEFAULT_PALETTE, PALETTES, paletteColours } from "../src/app/shorts/shortData";

/** Without `accentText` / `onAccent`, accent text is the accent and text on accent fills is the ink. */
const withDefaults = (p: { accent: string; ink: string; paper: string }) => ({ ...p, accentText: p.accent, onAccent: p.ink });

describe("shorts pop-look palettes", () => {
  it("uses the default palette (ember) when a brand names none", () => {
    expect(DEFAULT_PALETTE).toBe("ember");
    expect(paletteColours(brandSchema.parse({}))).toEqual(withDefaults(PALETTES.ember));
  });

  it("lets single brand colours override the palette", () => {
    const c = paletteColours(brandSchema.parse({ palette: "ember", accent: "#123456" }));
    expect(c).toEqual(withDefaults({ ...PALETTES.ember, accent: "#123456" }));
  });

  it("lets a dark accent set its own text colours", () => {
    const c = paletteColours(brandSchema.parse({ accent: "#A90707", ink: "#111111", accentText: "#E33B3B", onAccent: "#FFFFFF" }));
    expect(c).toMatchObject({ accent: "#A90707", ink: "#111111", accentText: "#E33B3B", onAccent: "#FFFFFF" });
  });

  it("rejects an unknown palette name", () => {
    expect(() => brandSchema.parse({ palette: "neon" })).toThrow();
  });
});
