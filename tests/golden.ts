/**
 * The format-plugins golden snapshot (planning/2026-11-13-format-plugins, gate F1).
 * Compiles and self-checks every git-tracked skit in `public/skits` with a deterministic voice and hashes
 * the result. A refactor that moves format code must leave every hash unchanged.
 *
 * `pnpm golden` checks; `pnpm golden --update` rewrites `tests/golden/compile.json`.
 * Nothing is written into the skit folders.
 */
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { images, library, musicLibrary, reactions, safeArea, series, sets, sfxLibrary } from "../src/data";
import { checkSkit, compileSkit, parseSkit, SkitError, skitLines, texOfSkit } from "../src/engine";
import { formats } from "../src/formats";
import { typeset } from "../src/node/equations";
import { fakeVoice } from "./director-fixtures";

const SKITS = path.join(import.meta.dirname, "../public/skits");
export const GOLDEN_FILE = path.join(import.meta.dirname, "golden/compile.json");

export type GoldenEntry = { program?: string; warnings?: string; check?: string; error?: string };

/** Numbers round to 12 significant digits first: libm differs in the last bit across platforms (a dB→gain `volume` hashed differently on Linux CI). */
const stable = (_k: string, x: unknown) => (typeof x === "number" && !Number.isInteger(x) ? Number(x.toPrecision(12)) : x);
const hash = (v: unknown) => crypto.createHash("sha256").update(JSON.stringify(v, stable)).digest("hex").slice(0, 16);

/** A stable voice: about 1 s per 3 words, so timing never depends on a local TTS run. */
const voiceFor = (skit: unknown) =>
  fakeVoice(skitLines(parseSkit(skit)).map((l) => ({ id: l.id, text: l.text, ...(l.spoken ? { spoken: l.spoken } : {}), durationMs: 400 + (l.spoken ?? l.text).split(/\s+/).length * 330 })));

const equationsFor = (skit: unknown) => Object.fromEntries(texOfSkit(skit as Parameters<typeof texOfSkit>[0]).map((tex) => [tex, typeset(tex)]));

/** Skits whose `skit.json` is in git, so local work-in-progress (gitignored) never shifts the snapshot. Null outside a checkout. */
const trackedIds = (): Set<string> | null => {
  try {
    const out = execFileSync("git", ["ls-files", "--", "*/skit.json"], { cwd: SKITS, encoding: "utf8" });
    return new Set(out.split("\n").filter(Boolean).map((f) => f.split("/")[0]!));
  } catch {
    return null;
  }
};

export const goldenIds = (): string[] => {
  const tracked = trackedIds();
  return fs
    .readdirSync(SKITS)
    .filter((id) => !id.startsWith("_") && fs.existsSync(path.join(SKITS, id, "skit.json")) && (!tracked || tracked.has(id)))
    .sort();
};

export const goldenEntry = (id: string): GoldenEntry => {
  const skit = JSON.parse(fs.readFileSync(path.join(SKITS, id, "skit.json"), "utf8"));
  try {
    const result = compileSkit({ skit, voice: voiceFor(skit), lib: library, sets, sfx: sfxLibrary, music: musicLibrary, reactions, safeArea, series, figures: { equations: equationsFor(skit), images }, formats });
    const check = checkSkit({ result, lib: library, sets, safeArea });
    return { program: hash(result.program), warnings: hash(result.warnings), check: hash(check) };
  } catch (e) {
    if (e instanceof SkitError) return { error: hash(e.diagnostics) };
    return { error: `throws: ${(e as Error).message.slice(0, 120)}` };
  }
};

export const goldenAll = (): Record<string, GoldenEntry> => Object.fromEntries(goldenIds().map((id) => [id, goldenEntry(id)]));
