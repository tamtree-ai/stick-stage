import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { VoiceManifestSchema } from "../src/engine/voice/schema";
import { alignmentWords, voiceElevenLabs } from "../scripts/lib/elevenlabs";

function alignment(text: string) {
  return {
    characters: Array.from(text),
    character_start_times_seconds: Array.from(text, (_, i) => i / 10),
    character_end_times_seconds: Array.from(text, (_, i) => (i + 1) / 10),
  };
}

it("groups character timings by whitespace, preserving punctuation", () => {
  expect(alignmentWords(alignment("Hi!  Bye."), "Hi!  Bye.")).toEqual([
    { text: "Hi!", startMs: 0, endMs: 300 },
    { text: "Bye.", startMs: 500, endMs: 900 },
  ]);
});

it("omits unusable alignment so prep can estimate timings", () => {
  expect(
    alignmentWords({ ...alignment("Hi"), character_end_times_seconds: [] }, "Hi"),
  ).toBeUndefined();
  expect(alignmentWords(alignment("Hello"), "Hi")).toBeUndefined();
  expect(alignmentWords(null, "Hi")).toBeUndefined();
});

it("voices spoken forms and preserves display text in the manifest", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "elevenlabs-test-"));
  try {
    const audio = Buffer.from("test audio");
    let request: { url: string; body: unknown; headers: Headers } | undefined;
    const fakeFetch: typeof fetch = async (url, init) => {
      request = {
        url: String(url),
        body: JSON.parse(String(init?.body)),
        headers: new Headers(init?.headers),
      };
      return new Response(
        JSON.stringify({
          audio_base64: audio.toString("base64"),
          alignment: alignment("two words"),
        }),
      );
    };
    const manifest = await voiceElevenLabs(
      dir,
      [{ id: "b1", speaker: "milo", text: "2 words", spoken: "two words" }],
      { model: "eleven_multilingual_v2", milo: { voice: "test-id" } },
      "fake-key",
      fakeFetch,
    );
    expect(request?.url).toBe(
      "https://api.elevenlabs.io/v1/text-to-speech/test-id/with-timestamps?output_format=mp3_44100_128",
    );
    expect(request?.body).toEqual({ text: "two words", model_id: "eleven_multilingual_v2" });
    expect(request?.headers.get("xi-api-key")).toBe("fake-key");
    expect(VoiceManifestSchema.parse(manifest).lines).toEqual([
      {
        id: "b1",
        speaker: "milo",
        text: "2 words",
        spoken: "two words",
        audio: "voice/b1.mp3",
        words: [
          { text: "two", startMs: 0, endMs: 300 },
          { text: "words", startMs: 400, endMs: 900 },
        ],
      },
    ]);
    expect(fs.readFileSync(path.join(dir, "voice", "b1.mp3"))).toEqual(audio);
    expect(JSON.parse(fs.readFileSync(path.join(dir, "voice.json"), "utf8"))).toEqual(manifest);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

it("validates the complete voice map before making requests", async () => {
  const fakeFetch: typeof fetch = async () => {
    throw new Error("should not call provider");
  };
  await expect(
    voiceElevenLabs(
      "unused",
      [
        { id: "a", speaker: "a", text: "Hi" },
        { id: "b", speaker: "b", text: "Bye" },
      ],
      { model: "test", a: { voice: "a" } },
      "fake-key",
      fakeFetch,
    ),
  ).rejects.toThrow('no voice for speaker "b"');
});

it("rejects a skit with no spoken lines instead of writing an invalid manifest", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "elevenlabs-test-"));
  try {
    await expect(voiceElevenLabs(dir, [], {}, "fake-key")).rejects.toThrow("No spoken lines");
    expect(fs.existsSync(path.join(dir, "voice.json"))).toBe(false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

it("leaves the existing voice manifest intact if the provider fails", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "elevenlabs-test-"));
  try {
    fs.writeFileSync(path.join(dir, "voice.json"), "existing");
    const fakeFetch: typeof fetch = async () => new Response("rate limited", { status: 429 });
    await expect(
      voiceElevenLabs(
        dir,
        [{ id: "b1", speaker: "a", text: "Hi" }],
        { a: { voice: "a" } },
        "fake-key",
        fakeFetch,
      ),
    ).rejects.toThrow("HTTP 429");
    expect(fs.readFileSync(path.join(dir, "voice.json"), "utf8")).toBe("existing");
    expect(fs.existsSync(path.join(dir, "voice"))).toBe(false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
