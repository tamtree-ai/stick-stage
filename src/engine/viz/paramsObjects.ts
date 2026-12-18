/** Params for the hero-object kinds (series 007 redesign): `doc`, `mail`, `cryostat`, `envelopes`. */
import { z } from "zod";
import { color, text } from "./paramsBase";

const line = z.string().min(1).max(70);

export const DocParams = z.strictObject({
  /** news: a newspaper clipping. memo: a typed paper. secret: a file with redaction bars. magazine: a page with a block of digits. proof: a fanned stack of pages. */
  variant: z.enum(["news", "memo", "secret", "magazine", "proof"]).default("news"),
  /** The masthead, date line or file header (small, mono). */
  kicker: line.optional(),
  /** The headline or title (big, serif). */
  title: z.string().min(1).max(100),
  /** Body lines (authors, a standfirst); grey text bars fill the rest. */
  lines: z.array(line).max(5).default([]),
  /** magazine: a long number printed in the page. */
  digits: z.string().regex(/^[0-9 ]{1,160}$/).optional(),
  /** secret: 0…1 the black bars over the lines lift (declassified). */
  redact: z.number().min(0).max(1).default(0),
  /** A word stamped across in the hand voice ("TOP SECRET", "declassified 1997"). */
  mark: z.string().min(1).max(30).optional(),
  markColor: color.default("myth"),
  /** proof: how many pages in the stack. */
  pages: z.number().int().min(1).max(7).default(1),
  /** Degrees of tilt (a clipping lies at an angle). */
  tilt: z.number().min(-12).max(12).default(-3),
  /** 0…1 the headline gets a marker swipe. */
  swipe: z.number().min(0).max(1).default(0),
});

export const MailParams = z.strictObject({
  left: text.default("you"),
  right: text.default("friend"),
  /** 0…1 the parcel travels from left to right along the route. */
  go: z.number().min(0).max(1).default(0),
  /** What travels: a box with a key taped on, or an open padlock. */
  carry: z.enum(["box-key", "padlock-open", "box-locked"]).default("box-key"),
  /** 0…1 a stranger halfway copies the key (a hand and a ghost key). */
  snoop: z.number().min(0).max(1).default(0),
});

export const CryostatParams = z.strictObject({
  /** Gold plates in the chandelier. */
  tiers: z.number().int().min(3).max(6).default(5),
  /** 0…1 the cold blue glow at the bottom (the chip). */
  cold: z.number().min(0).max(1).default(1),
  /** A caption under it ("needed: up to a million qubits"). */
  caption: text.optional(),
  /** 0…1 a second, much bigger chandelier ghosts in behind ("what it would take"). */
  scale: z.number().min(0).max(1).default(0),
});

export const EnvelopesParams = z.strictObject({
  /** 0…1 sealed envelopes drop into the drawer, labelled `stamp`. */
  stored: z.number().min(0).max(1).default(0),
  /** 0…1 they lift out and open (someday). */
  opened: z.number().min(0).max(1).default(0),
  stamp: text.default("today"),
  later: text.default("someday"),
});

export type DocP = z.infer<typeof DocParams>;
export type MailP = z.infer<typeof MailParams>;
export type CryostatP = z.infer<typeof CryostatParams>;
export type EnvelopesP = z.infer<typeof EnvelopesParams>;
