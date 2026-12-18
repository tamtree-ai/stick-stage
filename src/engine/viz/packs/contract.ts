/**
 * Figure packs: figure kinds that live outside the engine. A skit names the pack a figure needs
 * (`{ "pack": "explainers@1.4.0", "kind": "playa" }`); prep fetches that exact version from the pack
 * store into `generated/packs.json`; the compiler checks params against the pack's JSON Schema and
 * the composition imports the pack's code before it draws. The engine is never rebuilt for a kind.
 *
 * Store layout (published versions are never overwritten):
 *
 *   packs/index.json                       every pack, its versions and their kinds (the catalog reads it)
 *   packs/<name>/<version>/manifest.json   `PackManifest`
 *   packs/<name>/<version>/index.js        one ESM file; default export `{ kinds: { <kind>: Drawer } }`
 *   packs/<name>/<version>/<kind>.schema.json
 *
 * Pure data and schemas: no React, no fetch. Docs: `docs/figure-packs.md`.
 */
import { z } from "zod";

/**
 * The figure contract packs are built against: what a drawer receives (`PackDrawProps`) and the
 * helpers on the host (`PackHost`). Bump it when either changes in a way an old pack would misread;
 * the engine refuses a pack built for another version instead of failing mid-render.
 */
export const ENGINE_API = 1;

export const PACK_NAME = /^[a-z][a-z0-9-]{0,39}$/;
export const PACK_KIND = /^[a-z][a-z0-9-]{0,39}$/;
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
/** `name@1.4.0`: always an exact version, so an old skit keeps rendering the code it was made with. */
export const PACK_REF = /^[a-z][a-z0-9-]{0,39}@(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

export const packRef = (name: string, version: string) => `${name}@${version}`;
export const parsePackRef = (ref: string): { name: string; version: string } | undefined => {
  if (!PACK_REF.test(ref)) return undefined;
  const at = ref.indexOf("@");
  return { name: ref.slice(0, at), version: ref.slice(at + 1) };
};
/** Store-relative folder of one published version. */
export const packDir = (name: string, version: string) => `packs/${name}/${version}`;
export const PACK_INDEX_PATH = "packs/index.json";

/** A named point on a figure for `focus` and callouts, as fractions of its box. */
const anchor = z.tuple([z.number().min(-0.5).max(1.5), z.number().min(-0.5).max(1.5)]);

export const PackKindInfoSchema = z.strictObject({
  /** One line for the stager: what it draws and when to pick it. */
  description: z.string().min(1).max(400),
  /** File next to the manifest holding the params' JSON Schema. */
  schema: z.string().regex(/^[a-z0-9-]+\.schema\.json$/),
  anchors: z.record(z.string().regex(/^[A-Za-z0-9_-]+$/), anchor).optional(),
});
export type PackKindInfo = z.infer<typeof PackKindInfoSchema>;

export const PackManifestSchema = z.strictObject({
  schemaVersion: z.literal(1),
  name: z.string().regex(PACK_NAME),
  version: z.string().regex(SEMVER),
  engineApi: z.number().int().min(1),
  description: z.string().max(400).optional(),
  kinds: z
    .record(z.string().regex(PACK_KIND), PackKindInfoSchema)
    .refine((k) => Object.keys(k).length > 0, "a pack needs at least one kind"),
  /** The code file and its SHA-256 (hex); the fetch refuses bytes that don't match. */
  code: z.strictObject({ file: z.literal("index.js"), sha256: z.string().regex(/^[0-9a-f]{64}$/) }),
});
export type PackManifest = z.infer<typeof PackManifestSchema>;

export const PackIndexSchema = z.strictObject({
  schemaVersion: z.literal(1),
  packs: z.record(
    z.string().regex(PACK_NAME),
    z.strictObject({
      latest: z.string().regex(SEMVER),
      versions: z.record(
        z.string().regex(SEMVER),
        z.strictObject({
          engineApi: z.number().int().min(1),
          publishedAt: z.string(),
          kinds: z.record(z.string().regex(PACK_KIND), z.strictObject({ description: z.string() })),
        }),
      ),
    }),
  ),
});
export type PackIndex = z.infer<typeof PackIndexSchema>;

/** A pack version fetched for one skit: its manifest, each kind's JSON Schema and (for renders) its code. */
export const ResolvedPackSchema = z.strictObject({
  ref: z.string().regex(PACK_REF),
  manifest: PackManifestSchema,
  schemas: z.record(z.string(), z.record(z.string(), z.unknown())),
  /** The ESM source of `index.js` (already checked against `manifest.code.sha256`). */
  code: z.string().optional(),
});
export type ResolvedPack = z.infer<typeof ResolvedPackSchema>;

/** `generated/packs.json`: what prep fetched for a skit, so compile and render read local files only. */
export const PackCacheSchema = z.strictObject({
  schemaVersion: z.literal(1),
  packs: z.record(z.string(), ResolvedPackSchema),
});
export type PackCache = z.infer<typeof PackCacheSchema>;

/** The pack refs a raw skit uses (`figures[].pack`, top level and in scenes), sorted, deduped. */
export const packRefsOf = (skit: unknown): string[] => {
  const refs = new Set<string>();
  const scan = (figs: unknown) => {
    if (!Array.isArray(figs)) return;
    for (const f of figs) {
      const ref = (f as { pack?: unknown } | null)?.pack;
      if (typeof ref === "string") refs.add(ref);
    }
  };
  const doc = skit as { figures?: unknown; scenes?: unknown } | null;
  scan(doc?.figures);
  if (Array.isArray(doc?.scenes))
    for (const sc of doc.scenes) scan((sc as { figures?: unknown } | null)?.figures);
  return [...refs].sort();
};

/** Why a resolved pack can't be used with this engine, or `undefined`. */
export const packMismatch = (p: ResolvedPack): string | undefined =>
  p.manifest.engineApi !== ENGINE_API
    ? `pack ${p.ref} was built for figure contract engineApi ${p.manifest.engineApi}; this engine speaks ${ENGINE_API} (rebuild the pack against this engine, or render with an engine that speaks ${p.manifest.engineApi})`
    : packRef(p.manifest.name, p.manifest.version) !== p.ref
      ? `pack ${p.ref}: the store's manifest says ${packRef(p.manifest.name, p.manifest.version)}`
      : undefined;

/** Figure kinds for the stager: the engine's own, then every pack's latest version. */
export type CatalogFigures = {
  engineApi: number;
  builtin: string[];
  packs: { pack: string; kind: string; description: string }[];
};

export const catalogFigures = (
  builtin: readonly string[],
  index: PackIndex | undefined,
): CatalogFigures => ({
  engineApi: ENGINE_API,
  builtin: [...builtin],
  packs: Object.entries(index?.packs ?? {})
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([name, p]) => {
      // The newest version this engine can draw, so the stager never picks a kind the render refuses.
      const usable = Object.entries(p.versions)
        .filter(([, v]) => v.engineApi === ENGINE_API)
        .map(([ver]) => ver)
        .sort(cmpSemver);
      const ver = usable.at(-1);
      if (!ver) return [];
      return Object.entries(p.versions[ver]!.kinds)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([kind, k]) => ({ pack: packRef(name, ver), kind, description: k.description }));
    }),
});

export const cmpSemver = (a: string, b: string): number => {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i]! - pb[i]!;
  return 0;
};
