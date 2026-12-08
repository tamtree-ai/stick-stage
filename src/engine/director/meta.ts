import { z } from "zod";
import { ASPECTS, frameOfMeta } from "../format/aspect";
import { SeriesRefSchema } from "../series/schema";

/** Title, frame and post text. `parseSkit` fills `aspect`, `width` and `height`. */
export const MetaSchema = z
  .strictObject({
    title: z.string().min(1),
    fps: z.number().int().min(12).max(60).default(30),
    /** `9:16` short or `16:9` widescreen. Omitted with no size: a short. Size must match. */
    aspect: z.enum(ASPECTS).optional(),
    /**
     * `short`: a narrated short for the feed. QA holds it to 30–50 s and running over 50 s is an
     * **error**, not info: the 2026-12-07 pilot shipped at 84 s, past its plan's cap, and lost its
     * viewers before the payoff.
     */
    length: z.enum(["short"]).optional(),
    /** Pixel size. Omit both and set `aspect`, or set both to 1080×1920 or 1920×1080. */
    width: z.number().int().min(360).optional(),
    height: z.number().int().min(360).optional(),
    /** Post caption (batch render writes it to `<name>.txt`). Default: the title. */
    description: z.string().max(2000).optional(),
    hashtags: z.array(z.string().regex(/^#?[\p{L}\p{N}_]+$/u, "one word, no spaces")).default([]),
    /** Synthetic (TTS) voices: add the AI-voice disclosure line to the post text. */
    syntheticVoices: z.boolean().default(true),
    /** Season and episode for the post manifest. Does not post. */
    series: SeriesRefSchema.optional(),
    /**
     * Links printed first in the post text: a short's backlink to its full video ("Full case",
     * `{{LONG_URL}}` until the long one is up), a playlist, the sources page.
     */
    links: z.array(z.strictObject({ label: z.string().min(1).max(40), url: z.string().min(1).max(300) })).max(4).default([]),
    /** BCP 47. Tokenizing, timing and the font follow it. Default English. */
    language: z.string().min(2).max(16).optional(),
  })
  .superRefine((meta, ctx) => {
    const frame = frameOfMeta(meta);
    if (!frame.ok) ctx.addIssue({ code: "custom", path: [frame.path], message: frame.message });
  });
