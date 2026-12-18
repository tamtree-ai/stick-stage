/**
 * Build a figure pack from its source folder into store layout:
 *
 *   <src>/pack.json           { name, version, description?, kinds: { <kind>: { description, anchors? } } }
 *   <src>/<kind>.tsx          default export: the drawer, React.FC<PackDrawProps<P>>
 *   <src>/<kind>.schema.json  the params' JSON Schema
 *
 *   → <out>/packs/<name>/<version>/{index.js, manifest.json, <kind>.schema.json}
 *
 * `react`, `react/jsx-runtime` and `@stickstage/pack` are not bundled: they become reads of the host
 * object the engine sets before import, so the pack draws with the rendering engine's React and helpers.
 */
import { build, type Plugin } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import {
  ENGINE_API,
  PACK_KIND,
  PACK_NAME,
  PackManifestSchema,
  packDir,
  type PackManifest,
} from "../../src/engine/core";
import { packLib, PACK_HOST_GLOBAL } from "../../src/engine/viz/packs/host";
import { sha256 } from "../../src/node/packs";

const PackSourceSchema = z.strictObject({
  name: z.string().regex(PACK_NAME),
  version: z.string().regex(/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/),
  description: z.string().max(400).optional(),
  kinds: z.record(
    z.string().regex(PACK_KIND),
    z.strictObject({
      description: z.string().min(1).max(400),
      anchors: z.record(z.string(), z.tuple([z.number(), z.number()])).optional(),
    }),
  ),
});

const HOST = `globalThis[${JSON.stringify(PACK_HOST_GLOBAL)}]`;
const SHIMS: Record<string, string> = {
  react: `const R = ${HOST}.React; export default R; export const { createElement, Fragment, useMemo, useContext, memo, createContext } = R;`,
  "react/jsx-runtime": `const R = ${HOST}.React; export const Fragment = R.Fragment; export const jsx = (t, p, k) => R.createElement(t, k === undefined ? p : { ...p, key: k }); export const jsxs = jsx;`,
  "@stickstage/pack": `const H = ${HOST}; export const ENGINE_API = H.engineApi; export const { ${Object.keys(packLib).join(", ")} } = H.lib;`,
};
const FORBIDDEN = /^(remotion|@remotion\/|stickstage)/;

const hostPlugin: Plugin = {
  name: "stickstage-pack-host",
  setup(b) {
    b.onResolve({ filter: /.*/ }, (a) => {
      if (a.path in SHIMS) return { path: a.path, namespace: "pack-host" };
      if (FORBIDDEN.test(a.path))
        return {
          errors: [
            {
              text: `a pack may not import "${a.path}": frame, fps, theme and helpers come in the drawer's props and from "@stickstage/pack"`,
            },
          ],
        };
      return undefined;
    });
    b.onLoad({ filter: /.*/, namespace: "pack-host" }, (a) => ({
      contents: SHIMS[a.path]!,
      loader: "js",
    }));
  },
};

export type BuiltPack = { dir: string; manifest: PackManifest };

export const buildPack = async (src: string, outRoot: string): Promise<BuiltPack> => {
  const srcDir = path.resolve(src);
  const spec = PackSourceSchema.parse(
    JSON.parse(fs.readFileSync(path.join(srcDir, "pack.json"), "utf8")),
  );
  const kinds = Object.keys(spec.kinds);
  if (!kinds.length) throw new Error(`${src}/pack.json lists no kinds`);
  const schemas: Record<string, unknown> = {};
  for (const k of kinds) {
    for (const f of [`${k}.tsx`, `${k}.schema.json`])
      if (!fs.existsSync(path.join(srcDir, f))) throw new Error(`${src}: kind "${k}" needs ${f}`);
    const json = JSON.parse(fs.readFileSync(path.join(srcDir, `${k}.schema.json`), "utf8"));
    // The engine reads it with zod's JSON Schema reader: fail the build, not the first render.
    try {
      z.fromJSONSchema(json);
    } catch (e) {
      throw new Error(
        `${src}/${k}.schema.json is not a usable JSON Schema: ${(e as Error).message}`,
      );
    }
    schemas[`${k}.schema.json`] = json;
  }
  const entry = [
    ...kinds.map((k, i) => `import k${i} from "./${k}.tsx";`),
    `export default { engineApi: ${ENGINE_API}, kinds: { ${kinds.map((k, i) => `${JSON.stringify(k)}: k${i}`).join(", ")} } };`,
  ].join("\n");
  const res = await build({
    stdin: { contents: entry, resolveDir: srcDir, sourcefile: "pack-entry.js", loader: "js" },
    bundle: true,
    format: "esm",
    platform: "browser",
    target: "es2022",
    jsx: "automatic",
    minify: true,
    legalComments: "none",
    write: false,
    logLevel: "silent",
    plugins: [hostPlugin],
  });
  const code = res.outputFiles[0]!.contents;
  const dir = path.join(path.resolve(outRoot), packDir(spec.name, spec.version));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.js"), code);
  for (const [file, json] of Object.entries(schemas))
    fs.writeFileSync(path.join(dir, file), `${JSON.stringify(json, null, 2)}\n`);
  const manifest = PackManifestSchema.parse({
    schemaVersion: 1,
    name: spec.name,
    version: spec.version,
    engineApi: ENGINE_API,
    ...(spec.description ? { description: spec.description } : {}),
    kinds: Object.fromEntries(
      kinds.map((k) => [
        k,
        {
          description: spec.kinds[k]!.description,
          schema: `${k}.schema.json`,
          ...(spec.kinds[k]!.anchors ? { anchors: spec.kinds[k]!.anchors } : {}),
        },
      ]),
    ),
    code: { file: "index.js", sha256: sha256(Buffer.from(code)) },
  });
  fs.writeFileSync(path.join(dir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  return { dir, manifest };
};

/** Every pack source folder (one holding a `pack.json`) directly under `root`, sorted. */
export const packSources = (root: string): string[] =>
  fs.existsSync(root)
    ? fs
        .readdirSync(root, { withFileTypes: true })
        .filter((d) => d.isDirectory() && fs.existsSync(path.join(root, d.name, "pack.json")))
        .map((d) => path.join(root, d.name))
        .sort()
    : [];
