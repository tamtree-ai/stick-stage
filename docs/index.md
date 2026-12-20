---
title: Stick figure video generator
hide:
  - navigation
  - toc
---

<div class="ss-hero" markdown>

<div class="ss-hero-text" markdown>

# Write a premise. Get a finished short.

StickStage turns a few lines of dialogue into a captioned, lip-synced 9:16 video for YouTube
Shorts, TikTok or Reels. It's open source and runs on your own computer, with no account and no
API key.

[Make your first video](your-first-video.md){ .md-button .md-button--primary }
[:fontawesome-brands-github: Star on GitHub](https://github.com/tamtree-ai/stick-stage){ .md-button }

</div>

<figure class="ss-hero-video">
  <video src="media/fermi-paradox.mp4" poster="media/social-preview.png" autoplay muted loop playsinline controls></video>
  <figcaption>A science short made with StickStage. Turn the sound on.</figcaption>
</figure>

</div>

## Three commands to your first MP4

You need Node 22+ and pnpm. Or open it in
[GitHub Codespaces](https://codespaces.new/tamtree-ai/stick-stage) and skip the install.

```sh
git clone https://github.com/tamtree-ai/stick-stage && cd stick-stage
pnpm install && pnpm bootstrap
pnpm demo          # renders out/fine.mp4
```

Then make one of your own:

```sh
pnpm try my-cat-ignores-me
```

## What it makes

<div class="ss-gallery" markdown>

<figure>
  <img src="media/comedy-skit.gif" alt="Stick-figure comedy skit in a group chat" loading="lazy">
  <figcaption><strong>Comedy skits</strong><br>Stick figures, two to four people, one joke.</figcaption>
</figure>

<figure>
  <img src="media/science-short.gif" alt="Science short about coin flips" loading="lazy">
  <figcaption><strong>Science shorts</strong><br>Myth-flip explainers with diagrams timed to the words.</figcaption>
</figure>

<figure>
  <video src="media/blood-falls.mp4" poster="media/blood-falls.jpg" autoplay muted loop playsinline controls preload="metadata" aria-label="Narrated short: a stick figure explains why Blood Falls in Antarctica runs red"></video>
  <figcaption><strong>Narrated shorts</strong><br>One narrator, one mystery, a reveal at the end. "This Antarctic glacier bleeds red."</figcaption>
</figure>

<figure class="ss-wide">
  <img src="media/story.gif" alt="Narrated story about a lost balloon" loading="lazy">
  <figcaption><strong>Story episodes</strong><br>Narrated 16:9 cartoons with a cast of shapes.</figcaption>
</figure>

</div>

The comedy, science and story examples are in the repo, so `pnpm render <name>` makes them on
your machine. The narrated short is one we published on our science channel.

## Why StickStage

- **You write the joke. It does the rest.** It times the lines, draws the mouths to the audio,
  aims the camera for the punchline, and burns in the captions.
- **Runs locally.** Voices come from [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) on your
  CPU. When a line needs more feeling, Gemini TTS is one command away. Rendering never touches the
  network.
- **Everything is data.** A video is one JSON file. Characters, rooms, props and poses are JSON
  too, so adding one is a data change, not a rewrite.
- **Works with Claude Code.** Bundled skills turn "make a video about X" into a finished file.
- **Fits into other tools.** An HTTP render service and an AWS Lambda image, for when another
  program sends the work.

## Where to next

<div class="ss-next" markdown>

- **[Make a video](manual.md#if-you-are-making-a-video)**<br>
  From a blank folder to an MP4 you'd post.
- **[Set up a machine](manual.md#if-you-are-setting-the-machine-up-or-connecting-another-program)**<br>
  Install, the render service, Docker.
- **[Change the code](manual.md#if-you-are-writing-code)**<br>
  Characters, backgrounds, props and the engine.
- **[See what's new](changelog.md)**<br>
  The changelog, newest first.

</div>

StickStage is MIT licensed. It renders with [Remotion](https://www.remotion.dev), which is free
for individuals and companies of up to three people; larger companies need a
[Remotion company licence](https://www.remotion.dev/license).
