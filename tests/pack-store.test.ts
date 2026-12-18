import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { PACK_INDEX_PATH } from "../src/engine/core";
import { DEFAULT_PACK_STORE, packStoreFromEnv } from "../src/node/packs";
import { buildPack, packSources } from "../scripts/lib/packBuild";
import { checkPack, publishPack, storeWriter } from "../scripts/lib/packPublish";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC = path.join(ROOT, "packs/explainers");
let tmp: string;
let builtDir: string;

beforeAll(async () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pack-store-"));
  builtDir = (await buildPack(SRC, path.join(tmp, "dist"))).dir;
});

describe("pack store: where the engine reads packs", () => {
  it("defaults to this repo's pack-store/ on main, honours a set store, and turns off with `off`", () => {
    expect(packStoreFromEnv({})?.base).toBe(DEFAULT_PACK_STORE);
    expect(packStoreFromEnv({ STICKSTAGE_PACK_STORE: "" })?.base).toBe(DEFAULT_PACK_STORE);
    expect(packStoreFromEnv({ STICKSTAGE_PACK_STORE: "https://packs.example.com/" })?.base).toBe(
      "https://packs.example.com",
    );
    expect(packStoreFromEnv({ STICKSTAGE_PACK_STORE: "off" })).toBeUndefined();
  });
});

describe("pack store: checkPack", () => {
  const fresh = async () => {
    const dir = fs.mkdtempSync(path.join(tmp, "store-"));
    await publishPack(builtDir, storeWriter(dir));
    return dir;
  };

  it("passes a published version and names an unpublished one", async () => {
    expect((await checkPack(builtDir, storeWriter(await fresh()))).problem).toBeUndefined();
    const empty = fs.mkdtempSync(path.join(tmp, "empty-"));
    expect((await checkPack(builtDir, storeWriter(empty))).problem).toMatch(/is not published/);
  });

  it("fails when a published file differs (a change without a version bump)", async () => {
    const dir = await fresh();
    const schema = path.join(dir, "packs/explainers/1.0.0/tally.schema.json");
    fs.appendFileSync(schema, " ");
    expect((await checkPack(builtDir, storeWriter(dir))).problem).toMatch(/tally\.schema\.json/);
    await expect(publishPack(builtDir, storeWriter(dir))).rejects.toThrow(/immutable/);
  });

  it("fails when the version is missing from the index", async () => {
    const dir = await fresh();
    fs.writeFileSync(
      path.join(dir, PACK_INDEX_PATH),
      JSON.stringify({ schemaVersion: 1, packs: {} }),
    );
    expect((await checkPack(builtDir, storeWriter(dir))).problem).toMatch(/missing from/);
  });

  it("the committed pack-store/ holds every pack in packs/, byte for byte (`pnpm packs check`)", async () => {
    const store = storeWriter(path.join(ROOT, "pack-store"));
    const srcs = packSources(path.join(ROOT, "packs"));
    expect(srcs.length).toBeGreaterThan(0);
    for (const src of srcs) {
      const b = await buildPack(src, path.join(tmp, "check"));
      expect((await checkPack(b.dir, store)).problem).toBeUndefined();
    }
  });
});
