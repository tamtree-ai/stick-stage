import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import {
  catalogFigures,
  compileFigures,
  ENGINE_API,
  FIGURE_KINDS,
  FigureSchema,
  packRefsOf,
  PackIndexSchema,
  PALETTES,
  type Diagnostic,
  type ResolvedPack,
} from "../src/engine/core";
import { loadPack, packDrawer } from "../src/engine/viz/packs/runtime";
import { themeFor } from "../src/engine/viz/theme";
import {
  fetchPack,
  fetchPacks,
  PackError,
  packStore,
  prepPacks,
  sha256 as sha256Hex,
} from "../src/node/packs";
import { packRefsInBody } from "../src/server/validate";
import { buildPack } from "../scripts/lib/packBuild";
import { publishPack, storeWriter } from "../scripts/lib/packPublish";

const SRC = path.resolve(import.meta.dirname, "../packs/explainers");
const REF = "explainers@1.0.0";
let tmp: string;
let storeDir: string;
let builtDir: string;

beforeAll(async () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "packs-"));
  storeDir = path.join(tmp, "store");
  builtDir = (await buildPack(SRC, path.join(tmp, "dist"))).dir;
});

const compile = (fig: unknown, packs: Record<string, ResolvedPack> = {}) => {
  const diags: Diagnostic[] = [];
  const r = compileFigures({
    figures: [FigureSchema.parse(fig)],
    cues: [],
    fps: 30,
    width: 1080,
    height: 1920,
    lib: { packs },
    diags,
    pathOf: (i) => `figures[${i}]`,
  });
  return { ...r, diags };
};

describe("figure packs: build and publish", () => {
  it("builds store layout with a hash-pinned manifest", () => {
    const m = JSON.parse(fs.readFileSync(path.join(builtDir, "manifest.json"), "utf8"));
    expect(m).toMatchObject({
      name: "explainers",
      version: "1.0.0",
      engineApi: ENGINE_API,
      kinds: { tally: { schema: "tally.schema.json" } },
    });
    expect(m.code.sha256).toBe(sha256Hex(fs.readFileSync(path.join(builtDir, "index.js"))));
    const code = fs.readFileSync(path.join(builtDir, "index.js"), "utf8");
    // React and the helpers come from the host, never bundled.
    expect(code).toContain("__STICKSTAGE_PACK_HOST__");
    expect(code).not.toMatch(/react-dom|createRoot/);
  });

  it("publishes once, re-runs as a no-op, refuses changed bytes under the same version", async () => {
    const store = storeWriter(storeDir);
    expect(await publishPack(builtDir, store)).toEqual({ ref: REF, status: "published" });
    expect(await publishPack(builtDir, store)).toEqual({ ref: REF, status: "unchanged" });
    const index = PackIndexSchema.parse(
      JSON.parse(fs.readFileSync(path.join(storeDir, "packs/index.json"), "utf8")),
    );
    expect(index.packs.explainers!.latest).toBe("1.0.0");
    const changed = path.join(tmp, "changed");
    fs.cpSync(builtDir, changed, { recursive: true });
    const m = JSON.parse(fs.readFileSync(path.join(changed, "manifest.json"), "utf8"));
    m.code.sha256 = "0".repeat(64);
    fs.writeFileSync(path.join(changed, "manifest.json"), JSON.stringify(m));
    await expect(publishPack(changed, store)).rejects.toThrow(/immutable/);
  });

  it("lists pack kinds in the catalog next to the built-in ones", () => {
    const index = PackIndexSchema.parse(
      JSON.parse(fs.readFileSync(path.join(storeDir, "packs/index.json"), "utf8")),
    );
    const figs = catalogFigures(FIGURE_KINDS, index);
    expect(figs.builtin).toContain("playa");
    expect(figs.packs).toEqual([expect.objectContaining({ pack: REF, kind: "tally" })]);
    // A version for another figure contract is not offered.
    const other = {
      ...index,
      packs: {
        explainers: {
          ...index.packs.explainers!,
          versions: {
            "1.0.0": { ...index.packs.explainers!.versions["1.0.0"]!, engineApi: ENGINE_API + 1 },
          },
        },
      },
    };
    expect(catalogFigures(FIGURE_KINDS, other).packs).toEqual([]);
  });
});

describe("figure packs: fetch", () => {
  it("fetches manifest, schemas and checked code", async () => {
    const p = await fetchPack(packStore(storeDir), REF);
    expect(Object.keys(p.schemas)).toEqual(["tally.schema.json"]);
    expect(p.code).toContain("__STICKSTAGE_PACK_HOST__");
  });

  it("refuses code whose hash doesn't match, and a pack for another engineApi", async () => {
    const bad = path.join(tmp, "bad");
    fs.cpSync(storeDir, bad, { recursive: true });
    fs.appendFileSync(path.join(bad, "packs/explainers/1.0.0/index.js"), "\n//changed");
    await expect(fetchPack(packStore(bad), REF)).rejects.toMatchObject({ code: "pack-hash" });
    const mf = path.join(bad, "packs/explainers/1.0.0/manifest.json");
    fs.writeFileSync(
      mf,
      JSON.stringify({ ...JSON.parse(fs.readFileSync(mf, "utf8")), engineApi: ENGINE_API + 1 }),
    );
    await expect(fetchPack(packStore(bad), REF, { code: false })).rejects.toMatchObject({
      code: "pack-engine",
    });
  });

  it("names a missing version and an unset store", async () => {
    await expect(fetchPack(packStore(storeDir), "explainers@9.9.9")).rejects.toMatchObject({
      code: "pack-not-found",
    });
    await expect(fetchPacks(undefined, { figures: [{ pack: REF }] })).rejects.toBeInstanceOf(
      PackError,
    );
    expect(await fetchPacks(undefined, { figures: [{ kind: "plot" }] })).toEqual({});
  });

  it("prep writes generated/packs.json and reuses it offline", async () => {
    const dir = path.join(tmp, "skit");
    fs.mkdirSync(dir, { recursive: true });
    const skit = { scenes: [{ figures: [{ id: "t", kind: "tally", pack: REF }] }] };
    expect(packRefsOf(skit)).toEqual([REF]);
    expect((await prepPacks(dir, packStore(storeDir), skit)).fetched).toEqual([REF]);
    // No store now: the cached version is enough.
    expect((await prepPacks(dir, undefined, skit)).fetched).toEqual([]);
    await prepPacks(dir, undefined, { figures: [] });
    expect(fs.existsSync(path.join(dir, "generated/packs.json"))).toBe(false);
  });

  it("finds refs inside a model's reply text", () => {
    const reply = JSON.stringify({ figures: [{ id: "a", kind: "tally", pack: REF }] });
    expect(packRefsInBody({ reply, skit: {} })).toEqual([REF]);
  });
});

describe("figure packs: compile and draw", () => {
  let pack: ResolvedPack;
  beforeAll(async () => {
    pack = await fetchPack(packStore(storeDir), REF);
  });

  it("an unknown kind without a pack is a schema error; with a pack it parses", () => {
    expect(FigureSchema.safeParse({ id: "t", kind: "tally" }).success).toBe(false);
    expect(FigureSchema.safeParse({ id: "t", kind: "tally", pack: REF }).success).toBe(true);
    expect(
      FigureSchema.safeParse({ id: "t", kind: "tally", pack: "explainers@latest" }).success,
    ).toBe(false);
  });

  it("checks params against the pack's schema, with its defaults", () => {
    const ok = compile(
      { id: "t", kind: "tally", pack: REF, params: { count: 12 } },
      { [REF]: pack },
    );
    expect(ok.diags).toEqual([]);
    expect(ok.tracks[0]).toMatchObject({
      pack: REF,
      kind: "tally",
      base: { count: 12, color: "ink", seed: "tally" },
      anchors: { first: [0.12, 0.5] },
    });
    const bad = compile(
      { id: "t", kind: "tally", pack: REF, params: { count: 99, sparkle: true } },
      { [REF]: pack },
    );
    expect(bad.diags.map((d) => d.code)).toEqual(["figure-params", "figure-params"]);
    expect(bad.diags.map((d) => d.path)).toEqual(
      expect.arrayContaining(["figures[0].params.count"]),
    );
  });

  it("says which pack is missing, mismatched or lacks the kind", () => {
    expect(compile({ id: "t", kind: "tally", pack: REF }).diags[0]).toMatchObject({
      code: "figure-pack-missing",
      path: "figures[0].pack",
    });
    expect(compile({ id: "t", kind: "spiral", pack: REF }, { [REF]: pack }).diags[0]).toMatchObject(
      { code: "figure-pack-kind", expected: "tally" },
    );
    const old = { ...pack, manifest: { ...pack.manifest, engineApi: ENGINE_API + 1 } };
    expect(compile({ id: "t", kind: "tally", pack: REF }, { [REF]: old }).diags[0]).toMatchObject({
      code: "figure-pack-engine",
    });
  });

  it("imports the code against the host and draws", async () => {
    await loadPack(pack);
    const Draw = packDrawer(REF, "tally")!;
    expect(Draw).toBeTypeOf("function");
    const theme = themeFor(Object.values(PALETTES)[0]!);
    const svg = renderToStaticMarkup(
      React.createElement(
        "svg",
        null,
        React.createElement(Draw, {
          p: { count: 7, max: 20, color: "ink", seed: "x", caption: "days" },
          w: 600,
          h: 300,
          theme,
          reveal: 1,
          t: 1,
          unit: 1,
          fs: 30,
          id: "t",
          frame: 30,
          fps: 30,
        }),
      ),
    );
    expect(svg.match(/<line/g)?.length).toBe(7);
    expect(svg).toContain("days");
  });
});
