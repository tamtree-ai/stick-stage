/** Params for the sailing-stones short (series 010): `playa`, Racetrack Playa in perspective. */
import { z } from "zod";

const unit01 = z.number().min(0).max(1);

export const PlayaParams = z.strictObject({
  /** How many rocks (with trails) on the lake bed, the hero rock included. */
  count: z.number().int().min(1).max(40).default(9),
  /** 0…1: how far each rock has come along its path; its trail is drawn behind it, from the path's start. */
  move: unit01.default(1),
  /** 0…1: trail opacity (0 hides every trail, for "nobody saw one move"). */
  trails: unit01.default(1),
  /** Hero rock: where it sits on screen (fractions of the box) and how big it is (1 ≈ a quarter of the width). */
  heroX: unit01.default(0.68),
  heroY: unit01.default(0.6),
  heroSize: z.number().min(0.3).max(2.5).default(1),
  /** 0…1: shallow water over the lake bed. */
  pond: unit01.default(0),
  /** 0…1: the pond freezing, ice spreading from the left. */
  ice: unit01.default(0),
  /** 0…1: cracks racing across the ice, breaking it into panels. */
  crack: unit01.default(0),
  /** 0…1: the wind drives the panels, and the panels push the rocks on along their paths (a share of `push`). */
  drift: unit01.default(0),
  /** How far (share of each path) a full `drift` pushes the rocks. */
  push: unit01.default(0.4),
  /** 0…1: wind streaks. About 0.3 is a light breeze; 1 is a gale. */
  wind: unit01.default(0),
  /** 0…1: GPS pins drop onto the rocks one after another, each with a pulse. */
  gps: unit01.default(0),
  /** 0…1: night (dark sky, stars, moon, a darker lake bed). */
  night: unit01.default(0),
  /** 0…1: the sun's place on its arc, rising left (0) to setting right (1). */
  sun: unit01.default(0.3),
  /** 0…1: the water and ice dry away; the trails stay. */
  dry: unit01.default(0),
  seed: z.string().min(1).max(40).default("racetrack"),
});

export type PlayaP = z.infer<typeof PlayaParams>;
