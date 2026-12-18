/** This repo as a StickStage project: workspace, registries and the render backend. */
import path from "node:path";
import { formats } from "../../src/formats";
import { images, library, musicLibrary, pronunciations, reactions, safeArea, series, sets, sfxLibrary } from "../../src/data";
import { packStoreFromEnv, remotionBackend, workspace, type Project } from "../../src/node";

export const ROOT = path.resolve(import.meta.dirname, "../..");
export const WS = workspace(ROOT);
export const PROJECT: Project = { ws: WS, lib: library, sets, sfx: sfxLibrary, music: musicLibrary, reactions, safeArea, series, images, pronunciations, formats, packStore: packStoreFromEnv() };
export const BACKEND = remotionBackend({ entryPoint: path.join(ROOT, "src/app/index.ts") });
