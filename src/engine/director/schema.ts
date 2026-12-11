import { z } from "zod";
import { PlaceSchema } from "../set/compose";
import { SYMBOLS } from "../face/schema";
import type { Aspect } from "../format/aspect";
import { ScreenTextSchema, SignTextSchema } from "../lib/screenText";
import { DrawnPropSchema } from "../props/schema";
import { CharacterSchema } from "../rig/schema";
import { PartLabelSchema } from "../set/schema";
import { FRAMINGS } from "../shots/framing";
import { I18nSchema } from "../i18n/pack";
import { MetaSchema } from "./meta";
import { STYLE_IDS } from "./style";
import { FigureCueSchema, FigureSchema } from "../viz/schema";
import { LINE_ROLES, scienceFields } from "./science";
import { lookFields } from "./lookFields";
import { DatasetSchema, SpokenNumberSchema } from "./data";

/**
 * Skit document (`public/skits/<id>/skit.json`). Library ids (poses, expressions, props, sets,
 * characters, sfx) are checked by the compiler, which knows the library; this schema checks shape.
 */

export { AnchorSchema, type Anchor } from "./anchor";
import { AnchorSchema } from "./anchor";
import { CinemaBeatFields, SceneLightField } from "./cinemaSchema";
import { AudioSourceSchema, TextCueSchema, TimingSchema } from "./cues";
import { VerdictSchema } from "./verdictSchema";

const who = z.string().min(1);
const at = AnchorSchema.optional();
const hand = z.enum(["L", "R"]).default("R");

/** Gaze target: a cast member, the camera, or a point (fractions of the frame). */
export const LookTargetSchema = z.union([z.string().min(1), z.strictObject({ x: z.number(), y: z.number() })]);

export const ActionSchema = z.discriminatedUnion("do", [
  z.strictObject({ do: z.literal("pose"), who, pose: z.string().min(1), at, durationFrames: z.number().int().min(1).max(30).optional() }),
  z.strictObject({ do: z.literal("expression"), who, expression: z.string().min(1), at }),
  z.strictObject({ do: z.literal("look"), who, to: LookTargetSchema, at }),
  z.strictObject({ do: z.literal("turn"), who, facing: z.enum(["left", "right"]).optional(), at }),
  z.strictObject({ do: z.literal("hop"), who, at, height: z.number().min(0.02).max(0.4).optional() }),
  z.strictObject({ do: z.literal("nod"), who, at }),
  z.strictObject({ do: z.literal("slideTo"), who, mark: z.string().min(1), at, durationFrames: z.number().int().min(3).max(30).optional() }),
  z.strictObject({ do: z.literal("hold"), who, prop: z.string().min(1), hand, at, text: SignTextSchema.optional(), screen: ScreenTextSchema.optional() }),
  z.strictObject({ do: z.literal("putAway"), who, hand, at }),
  z.strictObject({ do: z.literal("drop"), who, hand, at }),
  z.strictObject({ do: z.literal("symbol"), who, symbol: z.enum(SYMBOLS), at, durationMs: z.number().min(100).max(10000).optional() }),
  z.strictObject({ do: z.literal("sit"), who, at }),
  z.strictObject({ do: z.literal("stand"), who, at }),
  /** Walk (or run) to a mark; `off-left` / `off-right` are entrances and exits. Faces the others on arrival. */
  z.strictObject({ do: z.literal("walkTo"), who, mark: z.string().min(1), at, speed: z.enum(["walk", "run"]).default("walk"), facing: z.enum(["left", "right"]).optional() }),
  /** Both step together and slap hands on the anchor. */
  z.strictObject({ do: z.literal("highFive"), who, with: z.string().min(1), at }),
  /** Step in and shove `target` on the anchor; they stagger back `distance` (fraction of frame width). */
  z.strictObject({ do: z.literal("shove"), who, target: z.string().min(1), at, distance: z.number().min(0.03).max(0.4).default(0.14) }),
  /** A stiff fall onto the ground (the faint). */
  z.strictObject({ do: z.literal("fall"), who, at }),
  /** A named gag. The compiler expands it into actions, a camera and SFX. */
  z.strictObject({ do: z.literal("gag"), who, gag: z.string().min(1), at, side: z.enum(["left", "right"]).optional() }),
]);
export type Action = z.infer<typeof ActionSchema>;
export const ACTION_KINDS = ActionSchema.options.map((o) => o.shape.do.value);
export const ShotSchema = z.strictObject({
  framing: z.enum(FRAMINGS),
  /** Cast member for face framings (`medium`, `close`, `extreme`, `ots`). */
  on: z.string().optional(),
  /** `ots` only: whose shoulder is in the foreground (the one `on` is talking to). */
  over: z.string().min(1).optional(),
  /** Accepted for readability: a framing change is always a hard cut. */
  cut: z.boolean().optional(),
  /** When in the beat the cut happens (default: beat start). */
  at,
  /** 4–6 frame spring zoom toward a cast member's face. */
  punchIn: z.strictObject({ on: z.string().min(1), at }).optional(),
  shake: z.strictObject({ at, durationMs: z.number().min(50).max(3000).default(400), intensity: z.number().min(0).max(1).default(0.5) }).optional(),
});
export type Shot = z.infer<typeof ShotSchema>;

export const SfxCueSchema = z.strictObject({ id: z.string().min(1), at, volume: z.number().min(0).max(2).default(1) });
export type SfxCue = z.infer<typeof SfxCueSchema>;
export { MAX_LIST_ITEMS, TextCueSchema, AudioSourceSchema, type TextCue } from "./cues";

export const BeatSchema = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]+$/, "letters, digits, - and _ only (it names the voice file)"),
  speaker: z.string().optional(),
  line: z.string().min(1).optional(),
  /** What the voice says when it differs from the caption (`line` shows "ħ = h/2π", the voice says "h-bar equals h over two pi"). */
  spoken: z.string().min(1).optional(),
  /** The line's job in its format (`myth`, `demo`, `why-it-felt-true`…). The director frames by it. */
  role: z.enum(LINE_ROLES).optional(),
  /** Act job (`qa/acts.ts`): `hook` (question by 8 s), `promise`, `rehook` (every ≤ 75 s), `reveal` (once). */
  tag: z.enum(["hook", "promise", "rehook", "reveal"]).optional(),
  /** A beat with no dialog: reactions, comedic pauses. Needs `durationMs` (default 900). */
  silent: z.boolean().default(false),
  durationMs: z.number().min(100).max(10000).optional(),
  /** Speaker's expression for this line (lands just before the line starts). */
  expression: z.string().optional(),
  /** Marks the punchline. Default: the last spoken beat. */
  punchline: z.boolean().optional(),
  /** Silence before the line; replaces the skit's default gap. */
  pauseBeforeMs: z.number().min(0).max(5000).optional(),
  /** Silence after the line. */
  holdAfterMs: z.number().min(0).max(5000).optional(),
  audio: AudioSourceSchema.default({ source: "tts" }),
  /** Free-form delivery hint for the TTS in the harness (e.g. "whispered", "flat"). */
  delivery: z.string().optional(),
  /**
   * Narrator beats: the cast member the voice-over is about. They get the punchline punch-in
   * and the reaction beat; without `focus` the camera holds the scene's shot.
   */
  focus: z.string().min(1).optional(),
  /** A thought: this cast member's voice, mouth shut, italic caption. Not the off-screen narrator. */
  voiceOver: z.boolean().optional(),
  /** Listeners' reaction expression on the last word, or `false` for none. Default from `reactions.json`. */
  reaction: z.union([z.string().min(1), z.literal(false)]).optional(),
  /** Optional: the default shot policy frames the beat when omitted. */
  shot: ShotSchema.optional(),
  actions: z.array(ActionSchema).default([]),
  sfx: z.array(SfxCueSchema).default([]),
  text: z.array(TextCueSchema).default([]),
  /** Diagram cues: show, hide, switch state, or tween a scene figure. */
  figures: z.array(FigureCueSchema).default([]),
  /** Explainers: numbers this line says, each checked against its dataset cell (`director/data.ts`). */
  numbers: z.array(SpokenNumberSchema).max(8).optional(),
  /** Verdict meter after this line: the share (0–100) blaming the meter's left side. Needs `overlay.verdict`. */
  verdict: z.number().min(0).max(100).optional(),
  ...CinemaBeatFields,
});
export type Beat = z.infer<typeof BeatSchema>;

export const CastSchema = z.strictObject({
  id: z.string().min(1),
  character: z.string().min(1),
  mark: z.string().min(1),
  /** Default: facing the center of the frame. */
  facing: z.enum(["left", "right"]).optional(),
  pose: z.string().optional(),
  expression: z.string().optional(),
  /** Start seated on the seat at this mark. */
  seated: z.boolean().default(false),
  holding: z.strictObject({ prop: z.string().min(1), hand, text: SignTextSchema.optional(), screen: ScreenTextSchema.optional() }).optional(),
  /** Name tag above the head in group shots ("me", "my brain", "reporter"). */
  label: z.string().min(1).max(24).optional(),
});
export type CastMember = z.infer<typeof CastSchema>;

import { FrameOverlayFields } from "./cinemaSchema";
export { TRANSITIONS, TransitionSchema, CardSchema, type Transition, type Card } from "./cues";
import { CardSchema, TransitionSchema, type Card } from "./cues";

/** The off-screen voice: beats whose `speaker` is the narrator's `id` are voice-over. */
export const NarratorSchema = z.strictObject({
  id: z.string().min(1).default("narrator"),
  /** Hints for the harness TTS, like a character's `voice`; `say` is the macOS dev voice. */
  voice: z
    .strictObject({
      provider: z.string().optional(),
      voiceId: z.string().optional(),
      settings: z.record(z.string(), z.unknown()).default({}),
      say: z.string().optional(),
    })
    .optional(),
  /** How narrator subtitles differ from dialog. */
  captionStyle: z.enum(["italic", "boxed"]).default("italic"),
  /** Name in the post text and `.srt`. */
  name: z.string().min(1).max(24).default("Narrator"),
});
export type Narrator = z.infer<typeof NarratorSchema>;

/** A cast member's placement in one scene (omitted fields come from the skit's `cast`). */
export const SceneCastSchema = z.strictObject({
  id: z.string().min(1),
  mark: z.string().min(1).optional(),
  facing: z.enum(["left", "right"]).optional(),
  pose: z.string().optional(),
  expression: z.string().optional(),
  seated: z.boolean().optional(),
  holding: z.strictObject({ prop: z.string().min(1), hand, text: SignTextSchema.optional(), screen: ScreenTextSchema.optional() }).optional(),
  label: z.string().min(1).max(24).optional(),
});

export const SceneSchema = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]+$/, "letters, digits, - and _ only"),
  /** Default: the skit's `set`. */
  set: z.string().min(1).optional(),
  /** A place described instead of a catalog set: `{ "setting": "park", "time": "sunset" }` (story kit). */
  place: PlaceSchema.optional(),
  /** Who is in this scene and where. Default: the whole cast at their skit marks (none on a card scene). `[]`: nobody (narrator-only). */
  cast: z.array(SceneCastSchema).optional(),
  /** How this scene comes in (ignored on the first scene). Default: a 400 ms fade. */
  // eslint-disable-next-line @remotion/non-pure-animation -- a skit field, not a CSS transition
  transition: TransitionSchema.optional(),
  /** POV card for this scene. Default: the skit's `overlay.pov` on the first scene only. */
  pov: z.string().max(80).optional(),
  /** A full-frame title card over the set, timed by the scene's (narrator) beats. */
  card: CardSchema.optional(),
  /** Words on a set part for this scene only. The shared set is unchanged. */
  labels: z.array(PartLabelSchema).max(6).optional(),
  /** Diagrams on the stage next to the cast (`docs/figures.md`). */
  figures: z.array(FigureSchema).max(12).optional(),
  /** A music bed from this scene on (an act cue), replacing the skit's `music` or the last scene's. */
  music: z.string().min(1).optional(),
  /** Explainers: this scene starts a YouTube chapter with this title. */
  chapter: z.string().min(1).max(60).optional(),
  ...SceneLightField,
  beats: z.array(BeatSchema).min(1),
});
export type Scene = z.infer<typeof SceneSchema>;

/** Title, frame and post text. Defined in `meta.ts` so this file stays under the line cap. */
export { MetaSchema } from "./meta";

/** The skit document (`skit.json`): one scene (`set` + `beats`) or several (`scenes`). */
export const SkitSchema = z
  .strictObject({
    /** Editor hint (JSON Schema path); ignored. */
    $schema: z.string().optional(),
    schemaVersion: z.literal(2),
    meta: MetaSchema,
    /** The set (single-scene skits), or the default set for scenes. */
    set: z.string().min(1).optional(),
    /** A described place instead of `set` (story kit, `set/compose.ts`); scenes may each have their own. */
    place: PlaceSchema.optional(),
    ...lookFields,
    /** `explainer`: a narrated 16:9 data story (`docs/explainer.md`). Any other value names a format plugin (`src/formats`). */
    format: z.union([z.enum(["skit", "explainer"]), z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "lowercase words joined by hyphens")]).optional(),
    /** Data for the named format plugin, keyed by its id; the plugin validates it. */
    extensions: z.record(z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), z.unknown()).optional(),
    /** Explainers: tables figures and spoken numbers reference as `"@id.column"` (`director/data.ts`). */
    datasets: z.record(z.string().regex(/^[A-Za-z0-9_-]+$/), DatasetSchema).optional(),
    /** Who is on stage. An explainer with a narrator may have nobody. */
    cast: z.array(CastSchema).max(4).default([]),
    /** Off-screen voice-over (optional). */
    narrator: NarratorSchema.optional(),
    /** More off-screen speakers (hosts drawn as figures, e.g. Nickel): voice-over lines, own voices. */
    voices: z.array(NarratorSchema).max(4).optional(),
    overlay: z
      .strictObject({
        pov: z.string().max(80).optional(),
        /**
         * Narrated shorts (`meta.length: "short"`): the top card leaves at this time (ms from the start),
         * when the hook's kinetic titles take over, so only one text is on screen at a time.
         */
        povUntilMs: z.number().int().min(300).max(15000).optional(),
        /** `poster`: the top card in Big Shoulders Display Black (a heavy condensed sans) instead of the lettering's title face. */
        povFace: z.enum(["title", "poster"]).optional(),
        /** 9:16 only: `top` draws image credits just inside the top safe edge instead of the bottom, where narrated shorts' captions sit. */
        creditAt: z.enum(["bottom", "top"]).optional(),
        /**
         * A hook card on frame 0 for muted viewers ("He read the whole universe."). Drawn like the
         * POV card, no "POV:" lead; it leaves when the first spoken line ends. First scene only.
         */
        hook: z.string().max(60).optional(),
        /** "Who's wrong?" meter across the top; beats tip it with `verdict` (`director/verdictSchema.ts`). Replaces `pov` and `hook`. */
        verdict: VerdictSchema.optional(),
        subtitles: z.boolean().default(true),
        /** Subtitle spot: y (fraction of height) and px size, clamped to the safe area. Omitted: the style's. */ ...FrameOverlayFields,
      })
      .default({ subtitles: true }),
    timing: TimingSchema,
    /** Words on a set part. Single-scene skits only; a multi-scene skit puts `labels` on each scene. */
    labels: z.array(PartLabelSchema).max(6).optional(),
    /** One bed from the music manifest. Ducked under dialog; silent on the punchline. */
    music: z.string().min(1).optional(),
    /** The lighting mood the skit opens in (a scene's `light` replaces it). */
    ...SceneLightField,
    /** Head beats and one gesture per line. Omitted means on. */
    speechMotion: z.enum(["auto", "off"]).optional(),
    /** How the director cuts. Omitted: the series style, else classic. */
    style: z.enum(STYLE_IDS).optional(),
    /** Opening. Omitted: the series `coldOpen`, else the POV card when the skit has one. */
    coldOpen: z.enum(["pov", "none", "teaser"]).optional(),
    /**
     * Workspace characters. Resolved before the catalog, so the catalog hash does not change.
     * Not shipped in `src/data/`.
     */
    characters: z.array(CharacterSchema).max(4).optional(),
    /**
     * Workspace props: drawn props (`kind: "drawn"`) this story needs and the catalog lacks.
     * Resolved before the catalog, like `characters`; `pnpm story promote` moves one into it.
     */
    props: z.array(DrawnPropSchema).max(8).optional(),
    /** Dubbed words, keyed by BCP 47. Staging stays; timing follows the new voice. */
    i18n: I18nSchema.optional(),
    /** Figures for a single-scene skit (a multi-scene skit puts them on each scene). */
    figures: z.array(FigureSchema).max(12).optional(),
    ...scienceFields,
    beats: z.array(BeatSchema).min(1).optional(),
    scenes: z.array(SceneSchema).min(1).optional(),
  })
  .superRefine((d, ctx) => {
    if (!d.cast.length && !(d.format === "explainer" && d.narrator))
      ctx.addIssue({ code: "custom", path: ["cast"], message: `a skit needs a cast (only an explainer with a narrator may have none)` });
    if (d.beats && d.scenes) ctx.addIssue({ code: "custom", path: ["scenes"], message: `use either "beats" (one scene) or "scenes", not both` });
    if (!d.beats && !d.scenes) ctx.addIssue({ code: "custom", path: ["beats"], message: `a skit needs "beats" (or "scenes")` });
    if (d.scenes && d.figures) ctx.addIssue({ code: "custom", path: ["figures"], message: `a multi-scene skit puts "figures" on each scene` });
    if (!d.set && !d.place && !d.scenes) ctx.addIssue({ code: "custom", path: ["set"], message: `a skit needs a "set" (or a "place")` });
    if (d.set && d.place) ctx.addIssue({ code: "custom", path: ["place"], message: `give a "set" or a "place", not both` });
    d.scenes?.forEach((sc, i) => {
      if (!sc.set && !sc.place && !d.set && !d.place) ctx.addIssue({ code: "custom", path: ["scenes", i, "set"], message: `scene "${sc.id}" needs a "set" or a "place" (or give the skit one)` });
      if (sc.set && sc.place) ctx.addIssue({ code: "custom", path: ["scenes", i, "place"], message: `scene "${sc.id}": give a "set" or a "place", not both` });
    });
    if (d.narrator && d.cast.some((c) => c.id === d.narrator!.id))
      ctx.addIssue({ code: "custom", path: ["narrator", "id"], message: `the narrator's id "${d.narrator.id}" is also a cast id; rename one` });
    d.voices?.forEach((v, i) => {
      if (d.cast.some((c) => c.id === v.id) || d.narrator?.id === v.id || d.voices!.findIndex((x) => x.id === v.id) !== i)
        ctx.addIssue({ code: "custom", path: ["voices", i, "id"], message: `voice id "${v.id}" is already a cast, narrator or voice id; rename one` });
    });
  });
type SkitParsed = z.infer<typeof SkitSchema>;
/** A parsed skit. `meta.aspect`, `width` and `height` are filled in by `parseSkit`. */
export type SkitDoc = Omit<SkitParsed, "meta"> & {
  meta: Omit<SkitParsed["meta"], "aspect" | "width" | "height"> & { aspect: Aspect; width: number; height: number };
};
export type SkitInput = z.input<typeof SkitSchema>;

/** One resolved scene, as the director compiles it (a single-scene skit is exactly this). */
export type Skit = Omit<SkitDoc, "set" | "place" | "beats" | "scenes"> & { set: string; beats: Beat[]; card?: Card };

/** Is this beat a voice-over (spoken by the skit's narrator)? */
export { docBeats, isNarration, voiceOf } from "./speakers";

export { ReactionTableSchema, SfxManifestSchema, type ReactionTable, type SfxManifest } from "./librarySchemas";
