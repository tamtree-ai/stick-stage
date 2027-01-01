/** Dev voice source: pnpm voice:elevenlabs <skitId> --voices=<voices.json>. */
import fs from "node:fs";
import path from "node:path";
import { formatDiagnostics, parseSkit, SkitError, skitLines } from "../src/engine";
import { series } from "../src/data";
import { skitDir } from "./lib/skit";
import { voiceElevenLabs } from "./lib/elevenlabs";

const id = process.argv[2];
const voicesPath = process.argv.find((arg) => arg.startsWith("--voices="))?.slice(9);
if (!id || !voicesPath) {
  console.error("usage: pnpm voice:elevenlabs <skitId> --voices=<voices.json>");
  process.exit(1);
}
const key = process.env.ELEVENLABS_API_KEY;
if (!key) {
  console.error("ELEVENLABS_API_KEY is not set in this shell");
  process.exit(1);
}
try {
  const dir = skitDir(id);
  const skit = parseSkit(JSON.parse(fs.readFileSync(path.join(dir, "skit.json"), "utf8")));
  const lines = skitLines(skit, [], series);
  const voices = JSON.parse(fs.readFileSync(voicesPath, "utf8"));
  const manifest = await voiceElevenLabs(
    dir,
    lines.map(({ id, speaker, text, spoken }) => ({
      id,
      speaker,
      text,
      ...(spoken ? { spoken } : {}),
    })),
    voices,
    key,
  );
  console.log(`voice:elevenlabs ${id}: ${manifest.lines.length} lines`);
} catch (e) {
  console.error(
    e instanceof SkitError ? formatDiagnostics(e.diagnostics) : e instanceof Error ? e.message : e,
  );
  process.exit(1);
}
