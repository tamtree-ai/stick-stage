/** ElevenLabs speech adapter for the development CLI only. Never used by the renderer. */
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { type VoiceManifest, type VoiceLine } from "../../src/engine/voice/schema";

const Alignment = z.object({
  characters: z.array(z.string()),
  character_start_times_seconds: z.array(z.number().nonnegative()),
  character_end_times_seconds: z.array(z.number().nonnegative()),
});
const ResponseSchema = z.object({
  audio_base64: z.string().min(1),
  alignment: z.unknown().optional(),
});
const VoiceMap = z
  .object({ model: z.string().min(1).default("eleven_multilingual_v2") })
  .catchall(z.unknown());
const SpeakerVoice = z.object({ voice: z.string().min(1) });

type Line = Pick<VoiceLine, "id" | "text" | "spoken"> & { speaker: string };
type Word = NonNullable<VoiceLine["words"]>[number];

/** Use original-text alignment; if it is absent or mismatched, let prep estimate timings. */
export function alignmentWords(value: unknown, text: string): Word[] | undefined {
  const parsed = Alignment.safeParse(value);
  if (!parsed.success) return undefined;
  const {
    characters,
    character_start_times_seconds: starts,
    character_end_times_seconds: ends,
  } = parsed.data;
  if (
    characters.join("") !== text ||
    starts.length !== characters.length ||
    ends.length !== characters.length
  )
    return undefined;
  const words: Word[] = [];
  let word: Word | undefined;
  for (let i = 0; i < characters.length; i++) {
    const char = characters[i]!;
    const start = starts[i]!;
    const end = ends[i]!;
    if (end < start || (i > 0 && start < starts[i - 1]!)) return undefined;
    if (/^\s+$/u.test(char)) {
      if (word) words.push(word);
      word = undefined;
    } else if (word) {
      word.text += char;
      word.endMs = Math.round(end * 1000);
    } else {
      word = { text: char, startMs: Math.round(start * 1000), endMs: Math.round(end * 1000) };
    }
  }
  if (word) words.push(word);
  return words.length ? words : undefined;
}

export async function voiceElevenLabs(
  dir: string,
  lines: readonly Line[],
  voices: unknown,
  key: string,
  request: typeof fetch = fetch,
): Promise<VoiceManifest> {
  if (!key) throw new Error("ELEVENLABS_API_KEY is not set in this shell");
  if (!lines.length) throw new Error("No spoken lines to voice");
  const map = VoiceMap.parse(voices);
  // Validate every mapping before making any billable request.
  const planned = lines.map((line) => {
    const voice = SpeakerVoice.safeParse(map[line.speaker]);
    if (!voice.success) throw new Error(`voices.json has no voice for speaker "${line.speaker}"`);
    if (!/^[\w-]+$/.test(line.id)) throw new Error(`Invalid voice line id: ${line.id}`);
    return { line, voice: voice.data.voice };
  });
  const files: { audio: Buffer; line: VoiceLine }[] = [];
  for (const { line, voice } of planned) {
    const text = line.spoken ?? line.text;
    const res = await request(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}/with-timestamps?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: { "xi-api-key": key, "Content-Type": "application/json" },
        body: JSON.stringify({ text, model_id: map.model }),
      },
    );
    if (!res.ok) throw new Error(`ElevenLabs: line ${line.id}: HTTP ${res.status}`);
    const result = ResponseSchema.parse(await res.json());
    const audio = Buffer.from(result.audio_base64, "base64");
    if (!audio.length) throw new Error(`ElevenLabs: line ${line.id}: empty audio`);
    const words = alignmentWords(result.alignment, text);
    files.push({
      audio,
      line: { ...line, audio: `voice/${line.id}.mp3`, ...(words ? { words } : {}) },
    });
  }
  // Don't overwrite the existing voices or manifest until all requests succeed.
  fs.mkdirSync(path.join(dir, "voice"), { recursive: true });
  for (const file of files) fs.writeFileSync(path.join(dir, file.line.audio), file.audio);
  const manifest: VoiceManifest = { schemaVersion: 1, lines: files.map((file) => file.line) };
  fs.writeFileSync(path.join(dir, "voice.json"), JSON.stringify(manifest, null, 2) + "\n");
  return manifest;
}
