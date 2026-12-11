import type { Finish } from "../shots/finishKinds";
import type { Lettering } from "../text/fonts";
import type { Character } from "../rig/schema";
import type { PropDef } from "../props/schema";
import type { SetDef } from "../set/schema";
import type { ExpressionKey } from "../face/expressions";
import type { PropKey } from "../props/schema";
import type { BrowKey, GazeKey, NodKey, SpeechClip, SymbolKey } from "../rig/actorState";
import type { GaitKey } from "../rig/gait";
import type { PoseKey } from "../rig/pose";
import type { SeatKey } from "../rig/seat";
import type { Camera } from "../shots/Stage";
import type { Framing } from "../shots/framing";
import type { PartLabel } from "../set/schema";
import type { CaptionPage } from "../text/captions";
import type { CreditEvent } from "../viz/compile";
import type { FigureTrack } from "../viz/track";
import type { BlackEvent, LightKey, PushKey, SceneScoreCue, ScoreCue } from "./cinema";

/** A format plugin's view over the stage (`views` on `SkitProgram`), scene frames. */
export type OverlayEvent = { view: string; from: number; to: number; props?: Record<string, unknown> };

/**
 * Compiled skit: frame-indexed tracks, fully resolved (no anchors, no defaults left to apply).
 * Plain JSON, so it can be passed as composition props and written to `generated/timeline.json`.
 */

export type Facing = "left" | "right";

/** Quick cartoon move to a new horizontal position (fraction of frame width). */
export type MoveKey = { frame: number; x: number; durationFrames: number; /** Default "snap" (cartoon slide); "linear" for walks. */ ease?: "snap" | "linear" };
export type FacingKey = { frame: number; facing: Facing };
export type HopKey = { frame: number; /** Fraction of figure height. */ height: number };

export type CastTrack = {
  id: string;
  character: string;
  seed: string;
  /** Name tag above the head in group shots. */
  label?: string;
  /** Starting position (fraction of frame width) and facing. */
  x: number;
  facing: Facing;
  poseKeys: PoseKey[];
  expressionKeys: ExpressionKey[];
  gazeKeys: GazeKey[];
  nodKeys: NodKey[];
  seatKeys: SeatKey[];
  propKeys: PropKey[];
  symbolKeys: SymbolKey[];
  speech: SpeechClip[];
  moveKeys: MoveKey[];
  facingKeys: FacingKey[];
  hopKeys: HopKey[];
  gaitKeys: GaitKey[];
  /** A brow lift on a question, added on top of the expression. */
  browKeys: BrowKey[];
  /** A stiff fall, rotating the body down onto the ground. */
  fallKeys: FallKey[];
};

export type FallKey = { frame: number };

export type BeatKind = "line" | "silent" | "reaction";

export type BeatSpan = {
  id: string;
  kind: BeatKind;
  /** Inserted by the director (the reaction close-up after the punchline). */
  synthetic: boolean;
  punchline: boolean;
  from: number;
  /** Exclusive. */
  to: number;
  speaker?: string;
  /** A voice-over line (the skit's narrator). */
  narrator?: boolean;
  /** Spoken beats: audio start/end frames. */
  audioFrom?: number;
  audioTo?: number;
};

/** A hard cut to a framing, locked off at the cut frame. */
export type ShotKey = {
  frame: number;
  framing: Framing;
  on?: string;
  /** `ots`: whose shoulder is drawn in the foreground. */
  over?: string;
  camera: Camera;
  /** Why the director put it there (for labels, the M5 self-check and debugging). */
  reason: string;
};

export type PunchIn = {
  frame: number;
  on: string;
  /** Stage point kept fixed on screen while zooming (the subject's head). */
  cx: number;
  cy: number;
  factor: number;
  durationFrames: number;
};

/** A camera move onto a figure (`focus` cue); no `camera`: back to the shot. Held until the next key. */
export type FocusKey = { frame: number; durationFrames: number; camera?: Camera };

export type Shake = { frame: number; durationFrames: number; intensity: number };

export type AudioClip = { frame: number; durationFrames: number; src: string; beatId: string };
export type SfxEvent = { frame: number; id: string; src: string; volume: number; durationFrames: number };
export type SlamEvent = { text: string; from: number; to: number };
/** A list reveal: item `i` pops in at `at[i]`; the list leaves at `to` (the next cut). */
export type ListEvent = { items: string[]; at: number[]; to: number };
/** A title card: the kicker from `kickerFrom`, title line `i` from `at[i]`, all until `to`. */
export type CardEvent = { kicker?: string; lines: string[]; kickerFrom: number; at: number[]; to: number };

/** The "Who's wrong?" meter: tips to `keys[i].value` (share blaming `sides[0]`) from `keys[i].frame`; the ask from `askFrom`. */
export type VerdictEvent = {
  question: string;
  sides: [{ id: string; name: string }, { id: string; name: string }];
  keys: { frame: number; value: number }[];
  /** The question stamps in on frame 0, then shrinks into the header. */
  intro: boolean;
  ask?: string;
  askFrom?: number;
};

export type Timeline = {
  schemaVersion: 1;
  title: string;
  fps: number;
  width: number;
  height: number;
  durationInFrames: number;
  set: string;
  /** Per-scene words on set parts. Absent when the scene has none. */
  labels?: PartLabel[];
  cast: CastTrack[];
  beats: BeatSpan[];
  shots: ShotKey[];
  punchIns: PunchIn[];
  shakes: Shake[];
  /** Figure focus moves (explainers). Absent when the scene has none. */
  focus?: FocusKey[];
  audio: AudioClip[];
  sfx: SfxEvent[];
  /** `held`: on screen at full size from `from` (no pop-in): narrated shorts, so frame 0 carries the card. */
  pov?: { text: string; from: number; to: number; held?: boolean; face?: "title" | "poster" };
  slams: SlamEvent[];
  lists: ListEvent[];
  card?: CardEvent;
  verdict?: VerdictEvent;
  pages: CaptionPage[];
  /** Caption pages for the `.srt` only, when on-screen subtitles are off. */
  srtPages?: CaptionPage[];
  /** Diagrams on the stage (absent when the scene has none). */
  figures?: FigureTrack[];
  /** Image credits burned in while a NASA / ESA image is up. */
  credits?: CreditEvent[];
  /** Where the credit line sits on a vertical frame (default bottom of the safe area). */
  creditAt?: "bottom" | "top";
  /** The skit's subtitle spot (`overlay.captions`), over the directing style's. */
  captionSpot?: { y?: number; fontSize?: number; look?: "bold" | "plain" };
  /** Picture aspect inside black bars (`overlay.letterbox`). */
  letterbox?: number;
  /** Soft set behind the cast in face shots (`overlay.depthOfField`). */
  depthOfField?: boolean;
  /** How narrator caption pages are drawn (skits with a narrator). */
  narratorCaption?: "italic" | "boxed";
  /** The style's targets, so QA checks the cut it was directed with. */
  directing?: { id: string; closeupBudgetMs: number; minPunchGapMs: number; minCloseupMs: number; oneThingFrames: number; length: [number, number]; pace?: "fast" };
  /** BCP 47. Captions and cards follow `direction`. */
  language?: string;
  direction?: "ltr" | "rtl";
  /** Slow push-ins (beat `push`). Absent when the scene has none. */
  pushes?: PushKey[];
  /** Lighting mood keys (scene `light`, beat `light`). */
  lights?: LightKey[];
  /** Cuts to black (beat `black`). */
  blackouts?: BlackEvent[];
  /** Beat `score` cues, scene frames (lifted into `Program.score`). */
  score?: SceneScoreCue[];
  /** Format plugin views (screen inserts, cards), drawn over the stage under the captions. */
  overlays?: OverlayEvent[];
};

/** How a scene comes in (`cut` has no overlap). */
export type SceneTransition = { type: "cut" | "fade" | "slide" | "wipe" | "clock-wipe" | "whip"; durationFrames: number };

export type ProgramScene = {
  id: string;
  /** First frame of the scene in the whole skit (transitions overlap the previous scene). */
  from: number;
  transitionIn?: SceneTransition;
  timeline: Timeline;
};

/** A compiled skit: one or more scene timelines joined by transitions (`generated/timeline.json`). */
export type Program = {
  schemaVersion: 1;
  title: string;
  fps: number;
  width: number;
  height: number;
  durationInFrames: number;
  scenes: ProgramScene[];
  /** Playback volume of the whip-pan / hook whoosh (`sfxVolume` of `whoosh`). Absent: silent. */
  whooshVolume?: number;
  /** Original bed. Absent when the skit names none. */
  music?: { src: string; gain: number; ducked: number };
  /** Bed changes from a scene's `music` on (act cues: mystery → build → drop → resolve), skit frames. */
  musicCues?: { frame: number; src: string; gain: number; ducked: number }[];
  /** Cued score (any beat `score`): replaces `music` / `musicCues`. Crossfades, stops, smooth ducking. */
  score?: ScoreCue[];
  /** A flash of a later frame, then a slide into beat one. */
  hook?: { kind: "teaser" | "slam"; scene: number; frame: number; prefixFrames: number; transitionFrames: number };
  /** The still the cover and thumbnail are framed from. */
  cover?: { scene: number; frame: number; title: string; badge?: string };
  /** `explainer`: long-form rules apply in QA (`qa/variety.ts`). */
  format?: "explainer";
  /** `meta.length: "short"`: the 30–50 s band, enforced as an error (`qa/story.ts`). */
  length?: "short";
  /** YouTube chapters (explainers): a title per scene start, the first at frame 0. */
  chapters?: { title: string; frame: number }[];
  /** Sets composed from described places (`place`), by id. The renderer looks here before the catalog. */
  sets?: Record<string, SetDef>;
  /** Workspace characters and props (the skit's `characters` / `props`), merged over the catalog when drawn. */
  characters?: Record<string, Character>;
  props?: Record<string, PropDef>;
  /** The skit's stage finish; absent means "flat". */
  finish?: Finish;
  /** Title and card lettering; absent means "sans". */
  lettering?: Lettering;
};
