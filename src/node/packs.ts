/**
 * Figure packs, Node side: read the pack store, fetch the exact versions a skit names (manifest,
 * schemas, code with its SHA-256 checked) into `generated/packs.json`, and read the pack index for
 * the catalog. Compile and render then read that local file only. Store: an http(s) base URL
 * (S3 / R2 behind a public or signed host) or a local folder, laid out as in `engine/viz/packs/contract.ts`.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  PACK_INDEX_PATH,
  PackCacheSchema,
  PackIndexSchema,
  PackManifestSchema,
  packDir,
  packMismatch,
  packRefsOf,
  parsePackRef,
  type PackCache,
  type PackIndex,
  type ResolvedPack,
} from "../engine/core";

export class PackError extends Error {
  constructor(
    readonly code:
      | "pack-store-unset"
      | "pack-not-found"
      | "pack-invalid"
      | "pack-hash"
      | "pack-engine"
      | "pack-store",
    message: string,
  ) {
    super(message);
  }
}

export type PackStore = {
  /** Where it reads from (for messages). */
  base: string;
  /** A store-relative file, or `undefined` when it does not exist. */
  read: (rel: string) => Promise<Buffer | undefined>;
};

/** A store from a base URL (`https://packs.example.com`) or a folder path. */
export const packStore = (base: string): PackStore => {
  if (/^https?:\/\//.test(base)) {
    const root = base.replace(/\/+$/, "");
    return {
      base: root,
      read: async (rel) => {
        let res: Response;
        try {
          res = await fetch(`${root}/${rel}`);
        } catch (e) {
          throw new PackError(
            "pack-store",
            `pack store ${root} unreachable: ${(e as Error).message}`,
          );
        }
        if (res.status === 404 || res.status === 403) return undefined;
        if (!res.ok)
          throw new PackError("pack-store", `pack store ${root}/${rel}: HTTP ${res.status}`);
        return Buffer.from(await res.arrayBuffer());
      },
    };
  }
  const root = path.resolve(base);
  return {
    base: root,
    read: async (rel) => {
      const file = path.join(root, rel);
      return fs.existsSync(file) ? fs.readFileSync(file) : undefined;
    },
  };
};

/**
 * The default pack store: this repo's `pack-store/` folder on `main`, read over raw GitHub. A pack
 * merged to `main` is live within minutes; nothing is rebuilt or redeployed.
 */
export const DEFAULT_PACK_STORE =
  "https://raw.githubusercontent.com/tamtree-ai/stick-stage/main/pack-store";

/**
 * `STICKSTAGE_PACK_STORE` as a store: a URL (S3, R2, another branch's raw folder) or a local folder.
 * Unset → {@link DEFAULT_PACK_STORE}; `off` → no store (built-in kinds and already-fetched packs only).
 */
export const packStoreFromEnv = (env: NodeJS.ProcessEnv = process.env): PackStore | undefined => {
  const v = env.STICKSTAGE_PACK_STORE?.trim();
  if (v === "off") return undefined;
  return packStore(v || DEFAULT_PACK_STORE);
};

export const sha256 = (b: Buffer | string) => createHash("sha256").update(b).digest("hex");

const parseJson = (b: Buffer, what: string): unknown => {
  try {
    return JSON.parse(b.toString("utf8"));
  } catch (e) {
    throw new PackError("pack-invalid", `${what} is not JSON: ${(e as Error).message}`);
  }
};

// Published versions never change, so a fetched pack is good for the life of the process.
const memo = new Map<string, Promise<ResolvedPack>>();

/** Fetch one exact pack version: manifest, every kind's schema and (unless `code: false`) its checked code. */
export const fetchPack = (
  store: PackStore,
  ref: string,
  o: { code?: boolean } = {},
): Promise<ResolvedPack> => {
  const withCode = o.code !== false;
  const key = `${store.base}|${ref}|${withCode}`;
  const hit = memo.get(key);
  if (hit) return hit;
  const p = (async (): Promise<ResolvedPack> => {
    const id = parsePackRef(ref);
    if (!id) throw new PackError("pack-invalid", `"${ref}" is not a pack ref (name@1.2.3)`);
    const dir = packDir(id.name, id.version);
    const raw = await store.read(`${dir}/manifest.json`);
    if (!raw)
      throw new PackError(
        "pack-not-found",
        `figure pack ${ref} is not in the pack store ${store.base} (no ${dir}/manifest.json)`,
      );
    const m = PackManifestSchema.safeParse(parseJson(raw, `${ref} manifest.json`));
    if (!m.success)
      throw new PackError(
        "pack-invalid",
        `${ref} manifest.json: ${m.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`,
      );
    const manifest = m.data;
    const schemas: Record<string, Record<string, unknown>> = {};
    for (const info of Object.values(manifest.kinds)) {
      if (schemas[info.schema]) continue;
      const b = await store.read(`${dir}/${info.schema}`);
      if (!b)
        throw new PackError("pack-invalid", `${ref}: ${info.schema} is missing from the store`);
      schemas[info.schema] = parseJson(b, `${ref} ${info.schema}`) as Record<string, unknown>;
    }
    const pack: ResolvedPack = { ref, manifest, schemas };
    const bad = packMismatch(pack);
    if (bad) throw new PackError("pack-engine", bad);
    if (!withCode) return pack;
    const code = await store.read(`${dir}/${manifest.code.file}`);
    if (!code)
      throw new PackError(
        "pack-invalid",
        `${ref}: ${manifest.code.file} is missing from the store`,
      );
    const got = sha256(code);
    if (got !== manifest.code.sha256)
      throw new PackError(
        "pack-hash",
        `${ref}: ${manifest.code.file} has SHA-256 ${got}, its manifest says ${manifest.code.sha256} (refusing changed code)`,
      );
    return { ...pack, code: code.toString("utf8") };
  })();
  memo.set(key, p);
  p.catch(() => memo.delete(key));
  return p;
};

/** Fetch every pack a skit names. Schemas only for validation (`code: false`); with code for renders. */
export const fetchPacks = async (
  store: PackStore | undefined,
  skit: unknown,
  o: { code?: boolean } = {},
): Promise<Record<string, ResolvedPack>> => {
  const refs = packRefsOf(skit);
  if (!refs.length) return {};
  if (!store)
    throw new PackError(
      "pack-store-unset",
      `the skit names figure packs (${refs.join(", ")}) but no pack store is set (STICKSTAGE_PACK_STORE)`,
    );
  const packs = await Promise.all(refs.map((r) => fetchPack(store, r, o)));
  return Object.fromEntries(packs.map((p) => [p.ref, p]));
};

const cacheFile = (dir: string) => path.join(dir, "generated", "packs.json");

/** The packs a previous prep wrote for the skit in `dir` (empty when none). */
export const loadPacks = (dir: string): Record<string, ResolvedPack> => {
  const file = cacheFile(dir);
  return fs.existsSync(file)
    ? PackCacheSchema.parse(JSON.parse(fs.readFileSync(file, "utf8"))).packs
    : {};
};

/**
 * Prep for figure packs: make `generated/packs.json` hold exactly the packs `skit.json` names, with
 * code. Packs already there are kept without a fetch (versions are immutable), so a skit whose packs
 * were fetched once renders offline. No packs named → the file is removed.
 */
export const prepPacks = async (
  dir: string,
  store: PackStore | undefined,
  skitJson?: unknown,
): Promise<{ refs: string[]; fetched: string[] }> => {
  const skit = skitJson ?? JSON.parse(fs.readFileSync(path.join(dir, "skit.json"), "utf8"));
  const refs = packRefsOf(skit);
  const file = cacheFile(dir);
  if (!refs.length) {
    fs.rmSync(file, { force: true });
    return { refs, fetched: [] };
  }
  const have = loadPacks(dir);
  const missing = refs.filter((r) => !have[r]?.code);
  const got = missing.length
    ? await fetchPacks(store, { figures: missing.map((pack) => ({ pack })) })
    : {};
  const doc: PackCache = {
    schemaVersion: 1,
    packs: Object.fromEntries(refs.map((r) => [r, got[r] ?? have[r]!])),
  };
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(doc));
  return { refs, fetched: missing };
};

/** The store's pack index (`undefined` without a store or before the first publish). Cached for `ttlMs`. */
export const packIndexReader = (store: PackStore | undefined, ttlMs = 60_000) => {
  let at = 0;
  let last: PackIndex | undefined;
  return async (): Promise<PackIndex | undefined> => {
    if (!store) return undefined;
    if (Date.now() - at < ttlMs) return last;
    const b = await store.read(PACK_INDEX_PATH);
    last = b ? PackIndexSchema.parse(parseJson(b, PACK_INDEX_PATH)) : undefined;
    at = Date.now();
    return last;
  };
};
