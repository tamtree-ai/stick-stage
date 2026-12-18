---
paths:
  - "public/skits/**"
  - "src/engine/viz/**"
  - "src/engine/director/**"
  - "src/engine/text/**"
  - "../planning/content/**"
---

# Screen rules (every video)

Follow `skills/screen-rules/SKILL.md` whenever you stage, restage, review or render a skit:

- No blank frame ever: every line has a big hero picture (≥ 15% of the frame, aim 40%+); text only annotates it.
- A picture comes up at the start of its line and is never hidden until the next one replaces it; each scene's first picture is there from frame 0. Only small text, counters and `state`/`focus` keep word timing.
- Nothing overlaps (picture/picture, text/text, off-frame, subtitle band). Several notes show one at a time.
- Subtitles: Inter (`MODERN_FONTS.text`), ~0.905 of the frame on 16:9; pictures end above 0.86.
- The first 2 s are full-frame and busy from frame 0. A different accent per chapter.
- Before hand-back: `pnpm check:fill <id>` → `blank frames: 0`, `collisions: 0`, then a whole-video frame sheet checked by eye.
