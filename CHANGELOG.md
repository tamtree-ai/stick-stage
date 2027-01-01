# Changelog

The notable changes to StickStage, newest first, grouped by month. The format follows
[Keep a Changelog](https://keepachangelog.com/).
[v0.1.0](https://github.com/tamtree-ai/stick-stage/releases/tag/v0.1.0), released on 20 December
2026, is the first tagged release. It includes everything here except the Unreleased section.

## Unreleased

### Added

- **ElevenLabs voices.** `pnpm voice:elevenlabs` uses your ElevenLabs voice IDs and adds
  character-derived word timings to the voice manifest (when supplied by the API).
  ([#27](https://github.com/tamtree-ai/stick-stage/issues/27))

- **A narrated short on the landing page.** "This Antarctic glacier bleeds red" (Blood Falls)
  joins the gallery as the example of a one-narrator short.

- **A landing page for the docs site.** A video, the three-command quickstart, a gallery and
  where to go next. The manual's index moved to
  [Manual](https://tamtree-ai.github.io/stick-stage/manual/).

### Changed

- **The manual now says voices are made on your computer.** Pages that said real voices come
  only from an outside tool now point to `pnpm voice:tts` (Kokoro) and `pnpm voice:openrouter`
  (Gemini TTS). Tamtree is described as an optional workflow tool, not a requirement.

## December 2026

### Added

- **A docs website.** The manual is now a searchable site at
  [tamtree-ai.github.io/stick-stage](https://tamtree-ai.github.io/stick-stage/), rebuilt on every
  merge. A broken link fails the pull request that adds it.
  ([#17](https://github.com/tamtree-ai/stick-stage/pull/17))
- **Figure packs.** New kinds of diagrams, counters and charts can ship without rebuilding the
  engine, the Docker image or the Lambda. A skit names the pack it needs, such as
  `explainers@1.0.0`, and the engine loads it while it renders. Packs are published to this repo's
  `pack-store/` and read from `main`, so there is nothing to host.
  `pnpm packs check` catches a pack that was changed but not published.
  [How figure packs work](https://tamtree-ai.github.io/stick-stage/figure-packs/).
  ([#15](https://github.com/tamtree-ai/stick-stage/pull/15))
- **Optional expressive voices.** Kokoro, on your own computer, is still the default. For more
  expression, Gemini TTS (through OpenRouter, `pnpm voice:openrouter`) takes an acting note per
  line, like "say this excitedly".
  ([#14](https://github.com/tamtree-ai/stick-stage/pull/14))
- **A modern look and film-style camera for series episodes.** A "modern" lettering style,
  dolly, crane and pull-back moves, over-the-shoulder shots, letterboxing and depth of field.
  Episodes render to `out/episodes/<show>/`.
  ([#13](https://github.com/tamtree-ai/stick-stage/pull/13))
- **Short colours for dark brand accents.** A short's brand can set `accentText` (the accent used
  as text on dark) and `onAccent` (text on accent fills), so a deep accent like a wine red stays
  readable. Brands that set neither look the same as before.

### Changed

- **Every pull request is checked.** Tests, typecheck, lint and the figure pack check run on
  every pull request and every push to `main`. They used to run only when started by hand.
  ([#16](https://github.com/tamtree-ai/stick-stage/pull/16))

### Fixed

- **Smooth stripes behind short panels.** The striped backdrop behind list and versus panels had a
  vertical seam and jumped back every 2.5 seconds, so each panel looked like it restarted. It now
  drifts evenly across the whole short.

## November 2026

### Added

- **Three new sound effects:** door knock, applause and camera shutter.
  ([#10](https://github.com/tamtree-ai/stick-stage/pull/10), thanks
  [Ilyrien](https://github.com/Ilyrien))
- **Voice loudness, measured.** `pnpm voice:measure` records each line's loudness and peak, the
  same way sound effects are already measured. The mix does not use the numbers yet.
  ([#11](https://github.com/tamtree-ai/stick-stage/pull/11), thanks
  [Ilyrien](https://github.com/Ilyrien))
- **New backgrounds for long explainers:** dawn, tide, cosmos and lab. The blue grid sets are
  retired.

### Fixed

- **Sound effects no longer clip.** They were levelled on the sample peak, so four of them went
  over 0 dB between samples (one by 3 dB). They are now levelled on the true peak, and the mix is
  capped on it. ([#10](https://github.com/tamtree-ai/stick-stage/pull/10))

## October 2026

### Added

- **Story episodes.** Narrated 16:9 cartoons with a cast of flat shapes, an illustrated finish
  and expressive voices. Characters are written as specs and places as descriptions.
  [Story episodes](https://tamtree-ai.github.io/stick-stage/stories/).
- **Render on AWS Lambda.** A container image that renders a skit on Lambda, for running many
  renders without a server.
- **Easier to find, and to use with AI coding agents.** `AGENTS.md` (read by Codex, Cursor,
  Copilot and Claude Code), `llms.txt`, "Cite this repository" through `CITATION.cff`, and a
  README FAQ. ([#9](https://github.com/tamtree-ai/stick-stage/pull/9))

## September 2026: the first version

### Added

- **Stick figures that act.** A rig with poses, expressions and face close-ups, and mouths
  lip-synced to the voice with Rhubarb (estimated from the words when Rhubarb is missing).
- **Rooms and props.** Sets with seats people sit on, and props held in the hand, dropped and
  picked up again.
- **An automatic director.** It times the lines and cuts the camera for the joke: two-shots,
  punch-ins and emotion close-ups.
- **Science shorts.** Diagrams that draw themselves, equations and credited space images, timed to
  the words, in the myth-flip format.
  [Making a science short](https://tamtree-ai.github.io/stick-stage/science-channel/).
- **A render service.** The same work over HTTP, so another program can send a skit and get the
  MP4 back. ([#1](https://github.com/tamtree-ai/stick-stage/pull/1))
- **Runs on its own.** Write a premise, render it with free local voices, and get an MP4, with no
  account and no API key.
- **The manual.** Written so a new person can go from a blank folder to a posted video.
