/**
 * Figure packs at render time: import a fetched pack's code, check it against the figure contract,
 * register its drawers. The app holds the render until they are in (`src/app/skit/PackGate.tsx`).
 * The code comes from `generated/packs.json` (prep fetched and hash-checked it), so the browser
 * makes no network request: it imports the source from a `data:` URL.
 */
import React from "react";
import { ENGINE_API, packMismatch, type ResolvedPack } from "./contract";
import { packHost, PACK_HOST_GLOBAL, type PackDrawer, type PackModule } from "./host";

const registry = new Map<string, Readonly<Record<string, PackDrawer>>>();
const loading = new Map<string, Promise<void>>();

/** The drawer for `kind` in the loaded pack `ref`, if it is loaded. */
export const packDrawer = (ref: string, kind: string): PackDrawer | undefined =>
  registry.get(ref)?.[kind];

export const isPackLoaded = (ref: string) => registry.has(ref);

const importModule = (code: string): Promise<{ default?: unknown }> => {
  const url = `data:text/javascript;charset=utf-8,${encodeURIComponent(code)}`;
  return import(/* webpackIgnore: true */ /* @vite-ignore */ url) as Promise<{ default?: unknown }>;
};

/** Import one pack and register its kinds. Idempotent per ref; rejects with a message naming the pack. */
export const loadPack = (pack: ResolvedPack): Promise<void> => {
  const pending = loading.get(pack.ref);
  if (pending) return pending;
  const p = (async () => {
    const bad = packMismatch(pack);
    if (bad) throw new Error(bad);
    if (!pack.code)
      throw new Error(
        `pack ${pack.ref}: no code in generated/packs.json (prep fetched it for validation only)`,
      );
    (globalThis as Record<string, unknown>)[PACK_HOST_GLOBAL] = packHost();
    const mod = (await importModule(pack.code)).default as Partial<PackModule> | undefined;
    if (!mod || typeof mod !== "object" || typeof mod.kinds !== "object" || mod.kinds === null)
      throw new Error(`pack ${pack.ref}: index.js has no default export { engineApi, kinds }`);
    if (mod.engineApi !== ENGINE_API)
      throw new Error(
        `pack ${pack.ref}: its code was built for engineApi ${String(mod.engineApi)}; this engine speaks ${ENGINE_API}`,
      );
    const missing = Object.keys(pack.manifest.kinds).filter(
      (k) => typeof mod.kinds![k] !== "function",
    );
    if (missing.length)
      throw new Error(
        `pack ${pack.ref}: index.js does not draw ${missing.join(", ")} (its manifest lists them)`,
      );
    registry.set(pack.ref, mod.kinds);
  })();
  loading.set(pack.ref, p);
  p.catch(() => loading.delete(pack.ref));
  return p;
};

/** One pack figure's body. Throws when its pack is not loaded: a missing figure must fail the render, not blank it. */
export const PackFigure: React.FC<
  Omit<Parameters<PackDrawer>[0], "p"> & {
    pack: string;
    kind: string;
    params: Record<string, unknown>;
  }
> = ({ pack, kind, params, ...props }) => {
  const Draw = packDrawer(pack, kind);
  if (!Draw)
    throw new Error(
      `figure pack ${pack} is not loaded (kind "${kind}"): render through <PackGate> with the skit's generated/packs.json`,
    );
  return <Draw {...props} p={params} />;
};
