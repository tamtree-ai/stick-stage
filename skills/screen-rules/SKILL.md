---
name: screen-rules
description: The screen rules every StickStage video must pass before it goes to the owner — no blank frame ever, pictures up before the words about them, nothing overlapping, subtitles in a reading font below the pictures, the busiest frame in the first 2 seconds, a colour per chapter — and the `pnpm check:fill` checker that enforces them. Use whenever you stage, restage, review or render any skit, explainer, long video, short or episode, and before any hand-back.
---

# Screen rules

Learned the hard way on Thin Lines Theory series 007 (Prime Locks, 2026-12-06): two renders were
rejected for exactly these problems, the third was approved. They apply to **every** video: long
16:9 explainers, shorts, story episodes, The Catch, crew and drama episodes. The owner's words:
"under no situation a page can be blank … show the details upfront, then speak to it."

Full case notes: `../planning/content/thin-lines-theory/series/007-prime-locks/learnings.md`.

## 1. Every frame has a big picture on it

- Every narrated line has a **hero**: an object, a scene, a photo, an animated figure, or the cast
  on stage, filling most of the frame (at least 15% of it; aim for 40%+).
- Text (titles, chips, dates, notes, quotes) only annotates a hero. **There is no text-only beat.**
  A line of text plus a subtitle on an empty ground is a blank frame.
- If a line has nothing to show, make something concrete: a document, a letter, a redacted file,
  a calendar, two houses and a parcel. Big, real, recognisable objects with several parts that
  change over time work best (the 007 calendar was the one thing the owner liked in draft 1).
- Draw scenes big. A small figure in the middle of a ground reads as empty.

## 2. Show the picture first, then talk about it

- A picture comes up at the **start of its line**, or the moment the previous picture leaves. It is
  never cued on the word it illustrates.
- A picture is **never hidden until the next one replaces it**.
- Each scene's first picture is on screen **from its first frame** (no split second of empty
  background on a cut).
- Only small things keep word timing: dates, notes, chips, a counter ticking, a `state` / `focus`
  change, a gesture. Emphasis lands on the word; entrances don't.
- Hand-staged builders: copy `upfront()` from
  `../planning/content/thin-lines-theory/series/007-prime-locks/long/build_skit.py`; it rewrites the
  cues this way after staging.

## 3. Nothing overlaps anything

- No picture on a picture, no text on text, nothing past the frame edge, nothing in the subtitle
  band.
- A new picture waits until the one in its space has gone.
- A figure with several notes shows **one at a time** (centred, dots for the earlier ones), never
  all side by side.
- Watch for figures' own inner labels hitting neighbours: the checker can't see them.
- Kinetic titles (`headline`) must land fully inside the frame: `check:fill` doesn't test the frame
  edge, so read every title on the strip (TLT stones, 2026-12-10: "ICE PUSHES ROCK" was clipped).

## 4. Subtitles

- A plain reading face: Inter (`MODERN_FONTS.text`), weight 600. Display faces (Fraunces,
  Bricolage, Kalam) are for titles only.
- Readable on every ground: on pale sets (ice, snow, bright sky) white text needs a dark outline or
  plate. Check the strip at every set change, not only the opening.
- On 16:9 they sit at about 0.905 of the frame height, and pictures end above 0.86. Don't let a
  9:16 safe-area margin push them up on a 16:9 video.

## 5. The first 2 seconds are the busiest of the video

- From frame 0 the screen is full: full-size, real-looking objects (007: two paper clippings, one
  with its headline being highlighted, a stack of papers popping in), then the hook's hero action
  lands on its key word (the padlock slams in on "picked").
- Never open by fading in from an empty ground.
- Never open on a still, even under a card that's held for reading: the picture under the card keeps
  moving, and the hero action (the impossible thing) is already happening at frame 0. A held card
  over a still scene loses viewers at 0:01 (TLT stones, Facebook retention, 2026-12-11).

## 6. Colour

- A different ground and accent per chapter. An accent means one thing (in 007, amber = primes and
  keys), never "the default highlight" on every chip, figure and note.
- Cards, chips and hand notes on an empty dark ground read as a slide deck, however modern the font.

## Check before every hand-back

1. `pnpm compile <id>` (or `pnpm check <id>`), then **`pnpm check:fill <id>`**. It reads
   `generated/timeline.json` and prints `blank frames: N` and `collisions: N`. **Both must be 0.**
   Scenes with cast on stage count as filled. The subtitle-band check runs on 16:9 only.
2. The engine's variety checks passing is not enough. Make a frame sheet sampled across the
   **whole** video (`pnpm sheet <id>`, or the ffmpeg tile in your format's skill) and look at every
   frame: something big on screen, no text clashing inside figures, nothing in the subtitles.
3. Say in the hand-back that both counts are 0 and the sheet was checked. If you leave a known
   exception, name it and say why.
