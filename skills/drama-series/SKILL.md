---
name: drama-series
description: Write and stage a scene or episode of a serialized drama (`format: "series"`), for any show with a bible. Covers the stranger test, stakes in the first 10 seconds, names and roles, people at risk, wants and obstacles, subtext, lines a TTS can act, coverage (over-the-shoulder, close-ups, two-shots), blocking, light, pacing, the series furniture, voicing and the hand-back. Use when asked for a drama scene, episode, pilot or test scene, or to fix one that "doesn't sound like a drama", is confusing, or is all talk.
---

# Drama series: write and stage

> **Screen rules (every video):** before staging, read `skills/screen-rules/SKILL.md`: no blank frame
> ever, pictures up at the start of their line (never on the word), nothing overlapping, Inter
> subtitles below the pictures, the busiest frame in the first 2 s. Before any hand-back,
> `pnpm check:fill <id>` must print `blank frames: 0` and `collisions: 0`, and a whole-video frame
> sheet must be checked by eye.

One skill for every drama show and every episode. What a show *is* (cast, world, season arc, what
each episode must set up) lives in its bible: `../planning/content/<show>/bible.md`. Read it first.
No bible → stop and ask; never invent a show's canon. Labs (`serieslab`) use placeholder people
and never carry a real show's story text into this repo.

The team owns the dialogue: you draft, they approve (the show's gate, e.g. The List G0). Never
publish or render a final from unapproved lines.

Reference scene: `public/skits/serieslab/` ("Names"). Field docs: `docs/skits.md` ("Drama cues",
film framing), `src/formats/series/schema.ts`.

## 1. The stranger test (before writing a line)

A viewer who missed every other episode must know, within **10 seconds**:

| Question | How it gets answered on screen |
|---|---|
| Where are we, and what's wrong? | A concrete fact in a line or an insert: "Halden cuts a third of engineering by Friday. A program picks who." Not "the draft", not "the system" |
| Who is this? | Name card on first appearance (`names`), and the name spoken early by someone else |
| What does each one want right now? | Visible in the first exchange: she came to hand something off; he is protecting something |
| What does it cost? | A named person with one human detail ("Priya, back from leave three weeks ago") |

Holding the core fact back for a twist doesn't build suspense, it just confuses people. Give away the
situation and hold back the *choice*.

## 2. Scene shape

Every scene is one turn: someone wants something, someone else is in the way, and by the end
something has changed that can't be undone.

1. **Hook (0–10 s):** the fact, plainly. An insert (email, message, dashboard) is the fastest.
2. **Entrance with intent:** the visitor wants something and avoids saying it. Small talk with an edge.
3. **Pressure:** the other one names it. Short lines, back and forth, faster.
4. **The turn:** the real ask or the real number, said simply. A held silence before it.
5. **Choice / cliffhanger:** a decision that costs a named person. End on the action (typing a
   name, not sending), not on a speech.

Scene length 60–120 s; an episode is 4–6 scenes with a recap and a countdown.

## 3. Line rules

- **Subtext:** people talk around what hurts. "You didn't come over to say goodnight." beats
  "I know you're here about the layoffs."
- **One idea per line, 2–10 words.** A long line is a speech; drama has almost none.
- **Concrete nouns:** names, numbers, days, objects. "Two out of five." "Friday, nine o'clock."
- **No exposition between people who both know it.** Put facts in inserts or in one blunt line
  from the person who'd say it.
- **Interruptions and silences** are lines too: "Reed..." then a cut; a `silent` beat for the
  look that answers.
- **Logic pass:** read every line against the ones before it: tense, cause, who knows what. "Then
  Tally chooses. And it chose Priya." contradicts itself (it can't have chosen if it only chooses later).
- **Ban:** "As you know", "We need to talk about", explaining feelings ("I feel betrayed"),
  quips that break the tension, any line both characters could say.
- **For the TTS** (local Chatterbox or Kokoro): punctuation is the acting. `...` holds a beat,
  `?` lifts, short sentences land. Use `delivery` words the voice rules know (`src/engine/voice/phrasing.ts`):
  `slow`/`dramatic`, `hushed`/`whisper`, `sad`/`tired`, `angry`/`annoyed`, `shocked`. Others are ignored. `spoken` fixes pronunciation without changing the caption.
  Chatterbox stutters on one-word lines ("Two." came out "Tee-two"): give it 2–4 words ("Two of them.").

## 4. Staging

**Look (whole show):** `overlay: { "letterbox": 2.39, "depthOfField": true, "captions": { "look": "plain", "y": 0.936, "fontSize": 38 } }`.

**Episode shape:** hook (recap, ≤ 15 s) → title over an establishing B-roll (an exterior with
`calm`, 6–9 s) → interior B-roll (the empty room, a face in screen light, 3–4 s each) → the scene
→ cliffhanger. The B-roll is the breath before the tension; the music only turns when the scene does.

**B-roll only when it earns its place.** A B-roll shot must do one of these, or cut it:
- move time or place (arriving at the building; late night now),
- show someone alone with a feeling before or after a line (Nell outside the door, deciding to go in),
- bookend: echo an earlier shot so the change shows (dusk tower → the same tower at night, one window lit).
Never between two lines of an argument; never two in a row without a reason; 2–8 s each.

**B-roll and camera moves** (`push` on a silent beat):

| Shot | Recipe |
|---|---|
| Aerial push to a building | scene with `"set": "city-dusk-aerial"`, `"cast": []`, one silent beat: `"push": { "factor": 2.3, "pan": 0.035, "rise": 0.145 }` ends on the lit window |
| Slow dolly across a room | `"shot": { "framing": "wide" }`, `"push": { "factor": 1.1, "pan": 0.05 }` |
| Face in screen light | `"shot": { "framing": "close", "on": "…" }`, `"push": { "factor": 1.06, "rise": 0.02 }` |
| Creep in during an argument | two-shot, `"push": { "factor": 1.15, "pan": 0.03 }` |
| Pull back to leave someone alone | `"shot": { "framing": "medium", "on": "…" }`, `"push": { "factor": 0.45 }` |
| Late-night bookend | scene with `"set": "city-night-aerial"`, `"cast": []`: `"push": { "factor": 1.5, "pan": 0.02, "rise": 0.09 }` toward the one lit window |
| Hesitation before an entrance | silent `close` on the visitor, `push` 1.06, an `expression` change halfway (sad → deadpan: she puts the mask on) |

**Screens are in the scene, never a cutaway:** an insert draws the device over the current shot
(blurred and dimmed behind it), so give the insert's beat a shot that belongs there: the reader in
`medium` or `close` (the screen is between them and us).

**Coverage:**

| Moment | Shot |
|---|---|
| Opening, entrances, anyone moving | `two` or `wide` (blocking needs room) |
| Back-and-forth | `ots` alternating: `{ "framing": "ots", "on": "<speaker>", "over": "<listener>" }` |
| One-word answers, the turn, the reaction | `close` on the face |
| Weight landing on someone | `push` (factor 1.1–1.25) on that face |
| The cliffhanger | `close` + `push`, then `black` |

Cut on the speaker by default; cut to the *listener* when the line hits them (a `silent` reaction
beat, 1.2–2 s). No close-up on every line; it stops meaning anything.

**Faces:** drama plays small. Use `neutral`, `deadpan`, `worried`, `sad`, `skeptical`, `annoyed`,
`angry`, `thinking`. The comedy faces (`crying` with its tear streams, `laughing`, `shocked`'s open
mouth, `cringe`, `embarrassed`) turn a turn into a gag; `shocked` only for a real jolt, once.

**Name cards** go on a shot of that person and end before the next cut (a card over someone
else's face names the wrong person).

**Blocking:** someone moves at every shift in power. Enter from `off-left`/`off-right`, step in to
press (`walkTo` a closer mark), turn away (`turn`) to avoid, leave to end it. Poses carry
attitude: `arms-crossed`, `think`, `slump`, `hands-on-hips`.

**Light:** open in the world's light (`fluorescent`, `day`); go `lowkey` or `window` as it turns;
`tense` for the worst moment; `memory` is the recap's.

**Pacing:** `timing.gapMs` ~400. Fast exchanges: `pauseBeforeMs: 0`. Before the turn and after
the hardest line: `pauseBeforeMs` 800–1500 or a `silent` beat. Vary it; an even rhythm sounds read,
not acted.

**Score:** `room` under the setup, `mystery` on the reveal, `build` from the pressure, `drop` on
the cliffhanger's last word, `stop` into black.

**Series furniture** (`extensions.series`): `previously` (recap scenes first, under 15 s, only the
facts this episode needs), title after the recap, `names` on first appearances, `inserts` for
facts (`body` for an email or message, `rows` for a ranking, `toast` for the alert), `typing` to
show a choice being made on screen (type a name, delete it, type another: the viewer sees the
decision, not just the result; a surprising result with no visible choice reads as a mistake), `countdown`
once per episode near the end.

## 5. Build, voice, check

```
pnpm compile <id>                              # fields, shots and why
pnpm voice:tts <id> --tts=chatterbox           # local, free; ~10 s per line on the CPU
pnpm render <id>                               # out/episodes/<show>/s01e01-<title>.mp4
```
No Gemini or other paid TTS unless the owner says so. Clear old `voice/*.wav` when you rewrite
lines (ids change). Watch the render, not stills. Then run the stranger test on the video: mute
the first 10 s (do the inserts and cards alone say what's wrong?), then watch with sound.

## 6. Hand-back

- The script as plain text (speaker: line), with silences and inserts marked.
- One line each: the hook fact, each character's want, the named cost, the choice.
- What you couldn't do (a set, a pose, a voice limit) and what you'd change.
- Which gate it waits on.
