# Voices

How draft voices and real voices fit into a video you would post is in [The files you hand over](files-you-hand-over.md). This page is the file contract any voice tool must match.

Whatever makes the voices writes the same files into the skit folder: `pnpm voice:tts` (Kokoro,
local), `pnpm voice:say` (macOS), `pnpm voice:openrouter` (Gemini TTS),
`pnpm voice:elevenlabs` (ElevenLabs with optional word timings), or another program such as
a Tamtree workflow. StickStage then handles lip-sync, captions and rendering.

## Files the voice tool writes

```
public/skits/<skitId>/
  voice/<lineId>.wav        # or .mp3 / .ogg, one file per spoken line
  voice.json                # manifest below
```

`voice.json` (validated by `VoiceManifestSchema` in `src/engine/voice/schema.ts`):

```json
{
  "schemaVersion": 1,
  "lines": [
    {
      "id": "b1",
      "speaker": "june",
      "text": "I'm fine. Totally fine.",
      "audio": "voice/b1.wav",
      "durationMs": 1830,
      "words": [ { "text": "I'm", "startMs": 40 }, { "text": "fine", "startMs": 260, "endMs": 610 } ]
    }
  ]
}
```

| Field | Required | Notes |
|---|---|---|
| `id` | yes | Beat or line id from the script |
| `text` | yes | **Exactly the script text.** Subtitles show this, never a transcript |
| `audio` | yes | Relative to the skit folder. WAV, MP3 or OGG |
| `durationMs` | no | The harness's measured `duration_seconds × 1000`. Prep measures it when missing |
| `spoken` | when the beat has one | What the audio says, when the beat's `spoken` differs from its caption (`text`: "ħ = h / 2π", `spoken`: "h-bar equals h over two pi"). Synthesize `spoken`, copy it here unchanged |
| `words` | no | Per-word start times, e.g. from Google TTS with one SSML `<mark>` before each word. `endMs` defaults to the next word's start. With `spoken`, these are timings of the spoken words |

**Without `words`** (OpenRouter plain text, macOS `say`), prep estimates word timings. It finds the
pauses in the audio by silence detection, matches them to the script's punctuation, and spreads
each phrase by syllables across its spoken span. Mouths always come from Rhubarb on the real
audio, so estimated word timings only affect subtitle highlighting and word anchors.

**Phrase-level marks** (`captions[{text, start_seconds}]` from the harness phrase-list mode) can
be passed as `words` holding one entry per phrase's first word. The aligner matches those words
and spreads the rest of each phrase between them.

## Which lines

For a skit, the lines are the spoken beats of `skit.json`: `id` = beat id, `text` = `line`,
`speaker` = cast id. The character JSON (`src/data/characters/<id>.json`) carries voice hints in
`voice` (`provider`, `voiceId`, `settings` for the harness; `say` for local dev), and a beat's
`delivery` is a free-form hint ("flat", "whispered"). `skitLines(skit)` in the engine returns
exactly this list.

**Performance (pauses and pace).** A TTS that reads a line flat ("A shell! A real one! It's mine!"
in one breath) sounds wrong. Each line from `skitLines` also carries the beat's `expression`. The
engine's `deliveryFor(line)` turns `expression`, `delivery` and `narrator` into a speaking speed
and a pause scale, and `phrasesOf(text, delivery)` splits the line at its punctuation with a pause
after each phrase (comma ≈ 220 ms, "!" ≈ 380, "." ≈ 420, "?" ≈ 460, "…" ≈ 650, scaled). Voice
phrase by phrase and join with those silences (`pnpm voice:tts` does; see `performLine` in
`scripts/lib/voice-tts.ts`). Prep finds the pauses by silence detection, so captions and mouths
line up with them.

**Pace.** A line may carry `pace: "fast"` when the skit's style (or its series' style) is a fast
one (`argument`). `deliveryFor` then speeds the line up (×1.14, capped at 1.28), cuts every pause
to 45 %, plays the mood a little bigger, and adds "keep it quick and punchy" to the acting
direction. A harness voicing with its own TTS should honour `pace` the same way; a person
recording should hear it as "no gaps, talk over the end of the other line".

**Spoken forms and pronunciations.** A line from `skitLines` (and from `POST /validate`) may carry
`spoken`: speak that instead of `text`, and return it in the manifest. Prep maps the spoken word
timings back onto the caption's tokens, so subtitles highlight "ħ" while the voice says "h-bar". A
line may also carry `pronounce: [{ word, say, ipa? }]` from `src/data/pronunciations.json`
(Schrödinger, muon, Planck…): pass them to the provider as SSML `<sub>`/`<phoneme>` or a lexicon.
`POST /render` refuses a manifest whose `spoken` doesn't match the skit (`voice-stale`).

**Voice-over lines** are beats whose `speaker` is the skit's `narrator.id` (default `"narrator"`).
They come out of `skitLines` with `narrator: true` and take their hints from the skit's
`narrator.voice` (same fields as a character's `voice`). The manifest line looks like any other,
with `speaker` = the narrator's id. Prep aligns their words (captions, anchors) but runs no
lip-sync: the prepared line has `mouthCues: []` and `source.mouth: "none"`.

## Then

```
pnpm render <skitId>      # prep (Rhubarb + word alignment, cached) → compile → out/<date>_<kind>_<skitId>/<skitId>.mp4
```

The harness triggers a render with `pnpm render <skitId>` once `voice.json` is in place. It exits non-zero and prints the diagnostics if the skit doesn't compile. `pnpm prep` does no network I/O. A re-run with unchanged audio and text is a full cache hit.
For local development without the harness, `pnpm voice:say <skitId>` writes the same files from
`script.json` using macOS `say`.
