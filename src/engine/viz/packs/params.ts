/** A pack kind's params schema: its published JSON Schema as zod, so pack params get the same checks, defaults and diagnostic paths as built-in kinds. */
import { z } from "zod";
import type { Diagnostic } from "../../director/diagnostics";
import { packMismatch, type ResolvedPack } from "./contract";

type Schema = z.ZodType<Record<string, unknown>>;
const cache = new Map<string, Schema | Error>();

/** The zod schema for `kind` in `pack`, or an `Error` saying why there is none. Cached by ref (published versions never change). */
export const packParamsSchema = (pack: ResolvedPack, kind: string): Schema | Error => {
  const key = `${pack.ref}:${kind}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const info = pack.manifest.kinds[kind];
  const json = info ? pack.schemas[info.schema] : undefined;
  let out: Schema | Error;
  if (!info)
    out = new Error(
      `pack ${pack.ref} has no kind "${kind}" (it has: ${Object.keys(pack.manifest.kinds).join(", ")})`,
    );
  else if (!json) out = new Error(`pack ${pack.ref}: ${info.schema} was not fetched`);
  else {
    try {
      out = z.fromJSONSchema(json as Parameters<typeof z.fromJSONSchema>[0]) as Schema;
    } catch (e) {
      out = new Error(
        `pack ${pack.ref}: ${info.schema} is not a usable JSON Schema (${(e as Error).message})`,
      );
    }
  }
  cache.set(key, out);
  return out;
};

/** The params schema for a pack figure, or `undefined` after a diagnostic at `path` (pack not fetched, built for another engine, no such kind). */
export const packSchemaFor = (
  ref: string,
  kind: string,
  packs: Readonly<Record<string, ResolvedPack>> | undefined,
  path: string,
  diags: Diagnostic[],
): Schema | undefined => {
  const pack = packs?.[ref];
  const fail = (code: string, message: string, expected?: string) => {
    diags.push({ level: "error", code, path, message, ...(expected ? { expected } : {}) });
    return undefined;
  };
  if (!pack)
    return fail(
      "figure-pack-missing",
      `figure pack ${ref} was not fetched for this skit`,
      "run `pnpm packs fetch <skitId>` (the server and `pnpm render` fetch it themselves), check the pack is published to the store (`pnpm packs index`), or check the name and version",
    );
  const bad = packMismatch(pack);
  if (bad) return fail("figure-pack-engine", bad);
  const s = packParamsSchema(pack, kind);
  if (s instanceof Error)
    return fail("figure-pack-kind", s.message, Object.keys(pack.manifest.kinds).join(", "));
  return s;
};
