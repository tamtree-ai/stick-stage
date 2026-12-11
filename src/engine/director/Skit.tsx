import React from "react";
import { POV, subtitleSpec } from "../text/layout";
import { AbsoluteFill, Html5Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import type { Library } from "../rig/actorState";
import type { SetDef } from "../set/schema";
import type { Finish } from "../shots/finishKinds";
import { letteringFont, posterFont, roleFont, type Lettering } from "../text/fonts";
import { Stage } from "../shots/Stage";
import { OtsShoulder } from "../shots/OtsShoulder";
import { CastLabels } from "../text/CastLabels";
import { CardText, ListText } from "../text/ExplainerText";
import { PovCard } from "../text/PovCard";
import type { SafeArea } from "../text/safeArea";
import { SlamText } from "../text/SlamText";
import { CreditLine } from "../text/CreditLine";
import { Subtitles } from "../text/Subtitles";
import { VerdictMeter } from "../text/VerdictMeter";
import { cameraAt, pictureHeightOf, shotAt } from "./camera";
import { Blackout, LightGrade, Overlays, type OverlayViews } from "./CinemaLayers";
import { stageActorsAt } from "./placement";
import { QaOverlay } from "./QaOverlay";
import { SFX_DUCK } from "../audio/mix";
import type { Timeline } from "./timeline";

const FACE_FRAMINGS: readonly string[] = ["medium", "close", "extreme", "ots"];

export type SkitProps = {
  timeline: Timeline;
  lib: Library;
  set: SetDef;
  safeArea: SafeArea;
  fontFamily: string;
  /** Debug overlay: beat, shot reason, frame. */
  showLabels?: boolean;
  /** `false`: mount no dialog or SFX audio (a preview on placeholder timings has no files). Default true. */
  audio?: boolean;
  /** Stage finish (the program's `finish`). */
  finish?: Finish;
  /** Title lettering (the program's `lettering`): cards, slams and figure labels. */
  lettering?: Lettering;
  /** Format plugin views for `timeline.overlays` (`stickstage/formats/views`). */
  views?: OverlayViews;
};

/** Renders a compiled skit: stage under the director's camera, dialog + SFX audio, text overlays. */
export const Skit: React.FC<SkitProps> = ({ timeline: tl, lib, set, safeArea, fontFamily, showLabels, audio = true, finish, lettering, views }) => {
  const frame = useCurrentFrame();
  const titleFont = letteringFont(lettering, fontFamily);
  // Look 2.0: body text moves to the display face, subtitles to the reading face; nothing carries an outline.
  const modern = lettering === "modern";
  const bodyFont = modern ? roleFont("display", fontFamily) : fontFamily;
  const captionFont = modern ? roleFont("text", fontFamily) : fontFamily;
  const { width: W, height: H, fps } = tl;
  const actors = stageActorsAt(lib, tl.cast, set, frame, fps, W);
  const camera = cameraAt(tl, frame);
  const shot = shotAt(tl, frame);
  const slamUp = tl.slams.some((s) => frame >= s.from - 4 && frame < s.to);
  // A kinetic `headline` is the caption while it is up (series 009 hook): subtitles step aside so no word shows twice.
  // A narrated short's held top card is the only text while it is up.
  const povHeld = !!tl.pov?.held && frame >= tl.pov.from && frame < tl.pov.to;
  const headlineUp = (tl.figures ?? []).some((f) => f.kind === "headline" && f.spans.some((s) => frame >= s.show.frame && (!s.hide || frame < s.hide.frame)));
  // The POV card sits where a face close-up puts the head, so it steps aside on face shots.
  const faceShot = FACE_FRAMINGS.includes(shot.framing);
  // Over the shoulder: the listener leaves the stage and comes back as the foreground shoulder.
  const ots = shot.framing === "ots" ? { over: actors.find((a) => a.id === shot.over), on: actors.find((a) => a.id === shot.on) } : undefined;
  const staged = ots?.over ? actors.filter((a) => a !== ots.over) : actors;
  const bar = tl.letterbox ? (H - pictureHeightOf(tl)) / 2 : 0;
  // A long lens: the tighter the face shot, the softer the room behind it.
  const blur = tl.depthOfField && faceShot ? Math.min(H, W) * (shot.framing === "medium" ? 0.004 : 0.007) : 0;
  const direction = tl.direction ?? "ltr";
  // Credits up at once share one line (an image credit and a data source, two charts side by side).
  const credits = [...new Set((tl.credits ?? []).filter((c) => frame >= c.from && frame < c.to).map((c) => c.text))];
  return (
    <AbsoluteFill style={{ background: "#ffffff" }}>
      <LightGrade keys={tl.lights} frame={frame}>
        <Stage set={set} actors={staged} width={W} height={H} frame={frame} camera={camera} fontFamily={modern ? bodyFont : titleFont} labels={tl.labels} figures={tl.figures} fps={fps} finish={finish} backgroundBlur={blur} lettering={lettering} />
        {ots?.over && ots.on ? <OtsShoulder over={ots.over} on={ots.on} camera={camera} width={W} height={H} groundY={set.groundY} frame={frame} fontFamily={titleFont} /> : null}
      </LightGrade>
      {audio && tl.audio.map((a) => (
        <Sequence key={`v-${a.beatId}`} from={a.frame} durationInFrames={a.durationFrames} layout="none">
          <Html5Audio src={staticFile(a.src)} />
        </Sequence>
      ))}
      {audio && tl.sfx.map((s, i) => (
        <Sequence key={`sfx-${i}`} from={s.frame} durationInFrames={s.durationFrames} layout="none">
          <Html5Audio src={staticFile(s.src)} volume={(f) => (tl.audio.some((a) => s.frame + f >= a.frame && s.frame + f < a.frame + a.durationFrames) ? s.volume * SFX_DUCK : s.volume)} />
        </Sequence>
      ))}
      <CastLabels
        actors={actors.map((a) => ({ ...a, label: tl.cast.find((c) => c.id === a.id)?.label }))}
        camera={camera}
        width={W}
        height={H}
        groundY={set.groundY}
        minY={safeArea.top * H}
        fontFamily={fontFamily}
      />
      {tl.pov && !faceShot ? <PovCard text={tl.pov.text} frame={frame} from={tl.pov.from} to={tl.pov.to} held={tl.pov.held} {...(tl.pov.held ? { fontSize: POV.heldFontSize } : {})} {...(tl.pov.face === "poster" ? { weight: 900 } : {})} width={W} height={H} safeArea={safeArea} fontFamily={tl.pov.face === "poster" ? posterFont(fontFamily) : titleFont} direction={direction} /> : null}
      {tl.card ? <CardText card={tl.card} title={tl.card.lines.join("\n")} frame={frame} width={W} height={H} safeArea={safeArea} fontFamily={titleFont} direction={direction} modern={modern} /> : null}
      {tl.lists.map((l, i) => (
        <ListText key={`list-${i}`} list={l} frame={frame} width={W} height={H} safeArea={safeArea} fontFamily={titleFont} direction={direction} modern={modern} />
      ))}
      {tl.verdict ? <VerdictMeter verdict={tl.verdict} frame={frame} width={W} height={H} safeArea={safeArea} fontFamily={fontFamily} /> : null}
      {bar > 0 ? <Letterbox bar={bar} /> : null}
      {/* Black under the overlays: title cards and series views are meant to sit on black. */}
      <Blackout tl={tl} frame={frame} />
      <Overlays events={tl.overlays} views={views} frame={frame} fps={fps} width={W} height={H} safeArea={safeArea} fontFamily={fontFamily} titleFont={titleFont} picture={{ top: bar, height: H - 2 * bar }} />
      <Subtitles hidden={slamUp || headlineUp || povHeld} {...subtitleSpec(tl.directing)} {...(modern ? { look: "modern" as const } : {})} {...tl.captionSpot} pages={tl.pages} frame={frame} fps={fps} width={W} height={H} safeArea={safeArea} style={{ fontFamily: captionFont }} narratorStyle={tl.narratorCaption} direction={tl.direction} />
      {tl.slams.map((s, i) => (
        <SlamText key={i} seed={`${tl.title}-${i}`} text={s.text} frame={frame} from={s.from} to={s.to} width={W} height={H} safeArea={safeArea} fontFamily={titleFont} direction={direction} modern={modern} />
      ))}
      {credits.length ? <CreditLine text={credits.join(" · ")} top={tl.creditAt === "top"} width={W} height={H} safeArea={safeArea} fontFamily={modern ? roleFont("digits", fontFamily) : fontFamily} modern={modern} /> : null}
      {showLabels ? <QaOverlay tl={tl} lib={lib} set={set} safeArea={safeArea} camera={camera} frame={frame} /> : null}
      {showLabels ? <SkitLabel tl={tl} frame={frame} /> : null}
    </AbsoluteFill>
  );
};

/** Scope bars: the picture band in the middle, black above and below (captions sit on them). */
const Letterbox: React.FC<{ bar: number }> = ({ bar }) => (
  <>
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: Math.ceil(bar), background: "#000" }} />
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: Math.ceil(bar), background: "#000" }} />
  </>
);

const SkitLabel: React.FC<{ tl: Timeline; frame: number }> = ({ tl, frame }) => {
  const beat = [...tl.beats].reverse().find((b) => b.from <= frame);
  const shot = shotAt(tl, frame);
  const punch = tl.punchIns.find((p) => p.frame <= frame && frame < p.frame + 30);
  const text = [
    `f${frame}  ${beat ? `${beat.id} (${beat.kind}${beat.punchline ? ", punchline" : ""})` : "lead-in"}`,
    `shot ${shot.framing}${shot.on ? ` on ${shot.on}` : ""}: ${shot.reason}${punch ? `  + punch-in ${punch.on}` : ""}`,
  ].join("\n");
  return (
    <div style={{ position: "absolute", left: 30, bottom: 40, color: "#fff", background: "#000b", font: "600 28px Menlo, monospace", padding: "8px 14px", borderRadius: 8, whiteSpace: "pre" }}>
      {text}
    </div>
  );
};
