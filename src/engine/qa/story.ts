import type { Expression } from "../face/schema";
import { EXPR_LEAD } from "../director/tracks";
import { CLOSEUP_BUDGET_MS, LAND_FRAMES, MIN_CLOSEUP_MS, MIN_PUNCH_GAP_MS } from "../director/shots";
import { msToFrame } from "../director/layout";
import { shotAt } from "../director/camera";
import type { Skit } from "../director/schema";
import type { BeatSpan, Program, Timeline } from "../director/timeline";
import { contrastRatio } from "../lib/color";
import { SLAM } from "../text/layout";
import type { Finding } from "./types";

/**
 * Story-level self-checks on a compiled timeline (plan M5): the punchline gets a camera event,
 * a reaction follows it, strong emotions get their face close-up within the budget, and one
 * dominant thing happens at a time.
 */

const FACE = ["medium", "close", "extreme", "ots"];
const isFace = (framing: string) => FACE.includes(framing);
const secs = (tl: Timeline, f: number) => `${(f / tl.fps).toFixed(2)}s`;

type Hint = (expression: string) => Expression["closeup"];

export const STORY_CHECKS = ["punchline-camera", "punchline-reaction", "emotion-closeups", "closeup-budget", "closeup-hold", "punch-gap", "one-thing", "hook", "length", "narrator-dominant", "cover-contrast"];

const budgetOf = (tl: Timeline) => tl.directing?.closeupBudgetMs ?? CLOSEUP_BUDGET_MS;
const punchGapOf = (tl: Timeline) => tl.directing?.minPunchGapMs ?? MIN_PUNCH_GAP_MS;
const holdOf = (tl: Timeline) => tl.directing?.minCloseupMs ?? MIN_CLOSEUP_MS;
const oneThingOf = (tl: Timeline) => tl.directing?.oneThingFrames ?? 8;

/** Above this share of the spoken time, voice-over turns the skit into a slideshow. */
export const NARRATOR_MAX_SHARE = 0.6;
/** `meta.length: "short"` band. Over the top is an error (results of the 2026-12-07 Tunguska pilot). */
export const SHORT_MIN_S = 30;
export const SHORT_MAX_S = 50;

const CONTACT_POSES = ["high-five"];

const skitBeat = (skit: Skit, id: string) => skit.beats.find((b) => b.id === id);

export const punchlineChecks = (tl: Timeline, skit: Skit): Finding[] => {
  const out: Finding[] = [];
  // A story ends; it doesn't land a joke, so the punchline camera and reaction rules don't apply.
  if (tl.directing?.id === "story" || tl.directing?.id === "explainer") return out;
  tl.beats.forEach((b, i) => {
    if (!b.punchline) return;
    const inBeat = (f: number) => f >= b.from && f <= b.to;
    const cuts = tl.shots.filter((s) => s.frame > 0 && inBeat(s.frame));
    const punches = tl.punchIns.filter((p) => inBeat(p.frame));
    // A voice-over punchline may land on its slam instead.
    const slam = b.narrator && tl.slams.some((sl) => inBeat(sl.from));
    const target = b.narrator ? (skitBeat(skit, b.id)?.focus ?? tl.cast[0]?.id ?? "milo") : (b.speaker ?? tl.cast[0]!.id);
    if (!cuts.length && !punches.length && !slam)
      out.push({
        check: "punchline-camera",
        level: "error",
        frame: b.from,
        message: b.narrator
          ? `voice-over punchline "${b.id}" has no punch-in, close-up or slam; give the beat "focus": "${target}", or a slam`
          : `punchline "${b.id}" has no shot change or punch-in; add "shot": { "framing": "two", "punchIn": { "on": "${target}" } } or a close-up`,
      });
    const faceOnSpeaker = cuts.some((c) => isFace(c.framing) && c.on === b.speaker);
    if (faceOnSpeaker && punches.length)
      out.push({ check: "punchline-camera", level: "warning", frame: b.from, message: `punchline "${b.id}" has both a face close-up and a punch-in; use one` });
    const next = tl.beats[i + 1];
    const optedOut = skitBeat(skit, b.id)?.reaction === false || tl.cast.length < 2;
    if (!optedOut && (!next || next.kind === "line"))
      out.push({
        check: "punchline-reaction",
        level: "error",
        frame: b.to,
        message: b.narrator
          ? `no reaction beat after voice-over punchline "${b.id}"; give it a "focus" (who reacts), add a silent beat, or set "reaction": false`
          : `no reaction beat after punchline "${b.id}"; add a silent beat, or set "reaction" on the punchline`,
      });
  });
  return out;
};

/** Hinted expression moments on silent / reaction beats (what the emotion close-up rule covers). */
const emotionMoments = (tl: Timeline, hint: Hint, b: BeatSpan) =>
  tl.cast.flatMap((c) =>
    c.expressionKeys
      .filter((k) => k.frame >= b.from - EXPR_LEAD - 1 && k.frame < b.to && hint(k.expression))
      .map((k) => ({ who: c.id, expression: k.expression, frame: k.frame + 1 })),
  );

export const closeupChecks = (tl: Timeline, skit: Skit, hint: Hint): Finding[] => {
  const out: Finding[] = [];
  const budget = msToFrame(budgetOf(tl), tl.fps);
  const faceCuts = tl.shots.filter((s) => isFace(s.framing));
  tl.beats.forEach((b, i) => {
    const sb = skitBeat(skit, b.id);
    // Skit-directed shots are the author's call; a slam (or list) is the beat's one dominant thing.
    // Voice-over beats count like silent ones: the emotion is acted, not spoken.
    const actedOnly = b.kind === "silent" || (b.narrator && !b.punchline);
    if ((b.kind === "line" && !actedOnly) || sb?.shot || (actedOnly && !b.punchline && sb?.text.length)) return;
    const ms = emotionMoments(tl, hint, b);
    if (!ms.length) return;
    const covered = ms.some((m) => {
      const live = shotAt(tl, m.frame);
      if (isFace(live.framing) && live.on === m.who) return true;
      return faceCuts.some((s) => s.on === m.who && s.frame >= m.frame - 1 && s.frame <= m.frame + LAND_FRAMES + 3);
    });
    if (covered) return;
    // Voice-over: the director skips a close-up the scene ends too soon to hold.
    if (b.narrator && ms[0]!.frame + LAND_FRAMES + msToFrame(MIN_CLOSEUP_MS, tl.fps) > tl.durationInFrames) {
      out.push({ check: "emotion-closeups", level: "info", frame: ms[0]!.frame, message: `${ms[0]!.who}'s ${ms[0]!.expression} in "${b.id}" is too near the scene end for a close-up` });
      return;
    }
    const afterPunch = tl.beats[i - 1]?.punchline === true;
    const recent = faceCuts.some((s) => s.frame < ms[0]!.frame && ms[0]!.frame - s.frame < budget);
    if (recent && !afterPunch && b.kind !== "reaction") {
      out.push({ check: "emotion-closeups", level: "info", frame: ms[0]!.frame, message: `${ms[0]!.who}'s ${ms[0]!.expression} in "${b.id}" stays in the two-shot (close-up budget)` });
      return;
    }
    out.push({ check: "emotion-closeups", level: "error", frame: ms[0]!.frame, message: `${ms[0]!.who}'s ${ms[0]!.expression} in "${b.id}" gets no face close-up` });
  });
  // Budget: one emotion close-up per ~3 s; the punchline → reaction pair counts once.
  const director = faceCuts.filter((s) => s.reason !== "skit shot");
  director.forEach((s, i) => {
    const prev = director[i - 1];
    // Pushing in on the face already in shot (close → extreme) is one escalating close-up.
    const pushIn = prev && prev.on === s.on && tl.shots[tl.shots.indexOf(s) - 1] === prev;
    if (prev && !pushIn && s.frame - prev.frame < budget && !s.reason.startsWith("reaction close-up"))
      out.push({ check: "closeup-budget", level: "warning", frame: s.frame, message: `two emotion close-ups ${secs(tl, s.frame - prev.frame)} apart (budget ${budgetOf(tl) / 1000} s)` });
  });
  // Never on two consecutive plain lines.
  let plainRun = 0;
  for (const b of tl.beats) {
    const plain = b.kind === "line" && !b.punchline;
    const face = faceCuts.some((s) => s.frame >= b.from && s.frame < b.to);
    plainRun = plain && face ? plainRun + 1 : 0;
    if (plainRun >= 2) out.push({ check: "closeup-budget", level: "warning", frame: b.from, message: `face close-ups on two plain lines in a row (at "${b.id}")` });
  }
  // A close-up holds ≥ 1 s before the next cut.
  const minHold = msToFrame(holdOf(tl), tl.fps) - 1;
  tl.shots.forEach((s, i) => {
    const end = tl.shots[i + 1]?.frame ?? tl.durationInFrames;
    if (isFace(s.framing) && end - s.frame < minHold)
      out.push({ check: "closeup-hold", level: "warning", frame: s.frame, message: `${s.framing} on ${s.on} holds only ${secs(tl, end - s.frame)}` });
  });
  return out;
};

export const pacingChecks = (tl: Timeline): Finding[] => {
  const out: Finding[] = [];
  const gap = msToFrame(punchGapOf(tl), tl.fps);
  tl.punchIns.forEach((p, i) => {
    const prev = tl.punchIns[i - 1];
    if (prev && p.frame - prev.frame < gap) out.push({ check: "punch-gap", level: "warning", frame: p.frame, message: `punch-ins ${secs(tl, p.frame - prev.frame)} apart (min ${MIN_PUNCH_GAP_MS / 1000} s)` });
  });
  // One dominant thing at a time: camera events and big gestures don't pile up.
  const events = [
    // The reaction close-up answering the punchline is one move with it, not a pile-up.
    ...tl.shots.filter((s) => s.frame > 0 && !s.reason.startsWith("reaction close-up")).map((s) => ({ frame: s.frame, what: `cut to ${s.framing}` })),
    ...tl.punchIns.map((p) => ({ frame: p.frame, what: "punch-in" })),
    ...tl.shakes.map((s) => ({ frame: s.frame, what: "shake" })),
  ].sort((a, b) => a.frame - b.frame);
  events.forEach((e, i) => {
    const prev = events[i - 1];
    if (prev && e.frame - prev.frame < oneThingOf(tl) && e.frame !== prev.frame)
      out.push({ check: "one-thing", level: "warning", frame: e.frame, message: `${prev.what} and ${e.what} within ${e.frame - prev.frame} frames` });
  });
  for (let a = 0; a < tl.cast.length; a++)
    for (let b = a + 1; b < tl.cast.length; b++)
      for (const ka of tl.cast[a]!.poseKeys.slice(1))
        for (const kb of tl.cast[b]!.poseKeys.slice(1))
          // Matching contact poses (a high-five) are one shared gesture.
          if (Math.abs(ka.frame - kb.frame) <= 3 && ka.pose !== "idle" && kb.pose !== "idle" && !(ka.pose === kb.pose && CONTACT_POSES.includes(ka.pose)))
            out.push({ check: "one-thing", level: "warning", frame: ka.frame, message: `${tl.cast[a]!.id} (${ka.pose}) and ${tl.cast[b]!.id} (${kb.pose}) gesture at the same time` });
  return out;
};

/** Whole-skit checks: the hook plays in the first second; length; voice-over share. */
export const programChecks = (p: Program): Finding[] => {
  const out: Finding[] = [];
  const tl = p.scenes[0]!.timeline;
  const first = tl.beats.find((b) => b.kind === "line");
  const hooked = p.hook?.kind === "teaser" || p.hook?.kind === "slam";
  if (!hooked && first && first.from > tl.fps)
    out.push({ check: "hook", level: "warning", frame: first.from, message: `the first line starts at ${secs(tl, first.from)}; the hook should play within the first second` });
  if (hooked && p.hook!.prefixFrames > p.fps * 2)
    out.push({ check: "hook", level: "warning", message: "the cold open runs longer than two seconds" });
  const spoken = p.scenes.flatMap((sc) => sc.timeline.beats).filter((b) => b.kind === "line" && b.audioTo !== undefined);
  const time = (bs: BeatSpan[]) => bs.reduce((t, b) => t + b.audioTo! - b.audioFrom!, 0);
  const narrated = time(spoken.filter((b) => b.narrator));
  // A skit with a narrator is an explainer: it may run longer.
  const styled = tl.directing?.length;
  const short = p.length === "short";
  const long = p.format === "explainer" && !short;
  const [lo, hi, kind] = short ? [SHORT_MIN_S, SHORT_MAX_S, "narrated shorts"] : long ? [styled?.[0] ?? 300, styled?.[1] ?? 900, "long-form explainers"] : narrated > 0 ? [30, 60, "explainers"] : [styled?.[0] ?? 15, styled?.[1] ?? 30, "two-person skits"];
  const len = p.durationInFrames / p.fps;
  if (short && len > hi)
    out.push({ check: "length", level: "error", message: `${len.toFixed(1)} s long: a narrated short must end by ${hi} s (cut lines, with the owner's OK, or tighten the voice)` });
  else if (len < lo || len > hi) out.push({ check: "length", level: "info", message: `${len.toFixed(1)} s long (${kind} target ${lo}–${hi} s)` });
  const share = narrated / (time(spoken) || 1);
  if (p.format !== "explainer" && share > NARRATOR_MAX_SHARE)
    out.push({ check: "narrator-dominant", level: "warning", message: `${Math.round(share * 100)}% of the spoken time is voice-over (max ${NARRATOR_MAX_SHARE * 100}%); give the characters more of it or it plays like a slideshow` });
  if (p.cover && contrastRatio(SLAM.fill, SLAM.outline) < 4.5)
    out.push({ check: "cover-contrast", level: "error", message: "the cover title does not clear the contrast floor" });
  return out;
};
