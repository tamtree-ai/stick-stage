/**
 * Render: pnpm render <skitId> [out.mp4] [--frames=a-b] [--debug] [--lang=es] [--quality=draft] [--post] [--timeout=<seconds>] [--concurrency=<tabs>]
 *   --post: refuse a science skit the owner hasn't approved (or that changed since).
 *   prepare (voice → mouths + word timings, cached) → compile (diagnostics) → render MP4.
 *   Default output: out/<YYYY-MM-DD>_<kind>_<skitId>/<skitId>.mp4, kind = short | long | lab (or --kind=3d …);
 *   `--debug` adds -debug, `--frames=a-b` adds -f<a>-<b>. See scripts/lib/outPath.ts.
 *   A full series episode (`format: "series"`) goes to out/episodes/<show>/s01e01-<title>.mp4 instead
 *   (a `--frames` range goes to the day's work folder, so it never overwrites the episode).
 * Anything that isn't a skit id is passed through to `remotion render` (labs); with no output path
 * it goes to out/<YYYY-MM-DD>_lab_<Comp>/<Comp>.mp4:
 *   pnpm render TalkLabClean
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { approvalStatus, isScienceSkit, parseSkit } from "../src/engine/core";
import path from "node:path";
import { prepIfVoiced, renderSkitMp4 } from "./lib/render";
import { compileSkitDir, isSkit, prepPacksDir, summarize } from "./lib/skit";
import { kindFlag, workDir } from "./lib/outPath";
import { ROOT } from "./lib/tools";

const args = process.argv.slice(2);
const [id, outArg] = args.filter((a) => !a.startsWith("--"));
const flag = (k: string) => args.find((a) => a === `--${k}` || a.startsWith(`--${k}=`))?.split("=")[1] ?? (args.includes(`--${k}`) ? "true" : undefined);

if (!id || !isSkit(id)) {
  const pass = args.filter((a) => !a.startsWith("--kind="));
  if (id && !outArg) pass.splice(pass.indexOf(id) + 1, 0, path.join(workDir(ROOT, id, { kind: kindFlag(args) ?? "lab" }), `${id}.mp4`));
  execFileSync(path.join(ROOT, "node_modules/.bin/remotion"), ["render", "src/app/index.ts", ...pass], { stdio: "inherit", cwd: ROOT });
  process.exit(0);
}

// --post: a render meant for posting. A science skit needs the owner's approval, matching its content.
if (flag("post") !== undefined) {
  const raw = JSON.parse(fs.readFileSync(path.join(ROOT, "public/skits", id, "skit.json"), "utf8"));
  const status = approvalStatus(raw);
  if (isScienceSkit(parseSkit(raw)) && !status.ok) {
    console.error(`not cleared for posting: ${status.message}`);
    process.exit(1);
  }
}
for (const w of prepIfVoiced(id)) console.warn(`WARNING: ${w}`);
const lang = flag("lang");
await prepPacksDir(id);
console.log(summarize(compileSkitDir(id, { lang }).program));
const frames = flag("frames")?.split("-").map(Number) as [number, number] | undefined;
const out = await renderSkitMp4(id, { debug: flag("debug") !== undefined, frames: frames?.length === 2 ? frames : undefined, out: outArg, lang, quality: flag("quality") === "draft" ? "draft" : undefined, timeoutMs: flag("timeout") ? Number(flag("timeout")) * 1000 : undefined, concurrency: flag("concurrency") ? Number(flag("concurrency")) : undefined, kind: kindFlag(args) });
console.log(path.relative(ROOT, out));
