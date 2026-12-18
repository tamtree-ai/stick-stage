import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { library, reactions, safeArea, sets, sfxLibrary } from "../src/data";
import { checkDraft, compileSkit, defineFormat, legacyFormatsOf, parseSkit, SkitError, skitLines, type FormatPlugin } from "../src/engine";
import { formats } from "../src/formats";
import { fakeVoice } from "./director-fixtures";

const skitOf = (id: string) => JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "../public/skits", id, "skit.json"), "utf8"));
const base = skitOf("familylab");

const compile = (skit: unknown, fmts?: readonly FormatPlugin[]) => {
  const lines = skitLines(parseSkit(skit)).map((l) => ({ id: l.id, text: l.text, durationMs: 400 + l.text.split(/\s+/).length * 330 }));
  return compileSkit({ skit, voice: fakeVoice(lines), lib: library, sets, sfx: sfxLibrary, reactions, safeArea, formats: fmts });
};
const codes = (f: () => unknown) => {
  try {
    f();
  } catch (e) {
    if (e instanceof SkitError) return e.diagnostics.map((d) => `${d.code} ${d.path}`);
    throw e;
  }
  return [];
};

const stamp = defineFormat({
  id: "stamp",
  schema: z.strictObject({ label: z.string().min(1) }),
  defaultStyle: "deadpan",
  checks: (_doc, ext) => (ext?.label === "bad" ? [{ level: "error", code: "stamp-bad", path: "extensions.stamp.label", message: "bad label" }] : []),
  review: (_doc, ext) => [{ level: "warning", code: "stamp-review", path: "extensions.stamp", message: `reviewed ${ext?.label}` }],
  finish: (program, _doc, ext) => ({ ...program, title: `${program.title} [${ext?.label}]` }),
});
const stamped = (ext: unknown = { label: "S1E1" }, extra: Record<string, unknown> = {}) => ({ ...base, format: "stamp", extensions: { stamp: ext }, ...extra });

describe("legacy resolver names what the built-in switches already do", () => {
  it.each([
    ["familylab", ["skit"]],
    ["costco-margins", ["explainer"]],
    ["the-drawer", ["explainer"]],
    ["coin-due", ["science"]],
    ["split-evenly", ["verdict"]],
  ])("%s → %j", (id, want) => expect(legacyFormatsOf(parseSkit(skitOf(id)))).toEqual(want));
  // No tracked skit is both; a science skit set to the explainer format stands in.
  it("an explainer that is also science → both", () => expect(legacyFormatsOf(parseSkit({ ...skitOf("coin-due"), format: "explainer" }))).toEqual(["explainer", "science"]));
});

describe("format plugins", () => {
  it("ship series", () => expect(formats.map((f) => f.id)).toEqual(["series"]));

  it("compile exactly as before when no plugin is named", () => {
    expect(compile(base, [stamp]).program).toEqual(compile(base).program);
  });

  it("apply checks, finish and review", () => {
    const r = compile(stamped(), [stamp]);
    expect(r.program.title).toMatch(/\[S1E1\]$/);
    expect(r.warnings.map((d) => d.code)).toContain("stamp-review");
  });

  it("apply the default aspect only when the skit leaves it unset", () => {
    const wide = defineFormat({ id: "wide", defaultAspect: "16:9" });
    const doc = { ...base, format: "wide" };
    expect(parseSkit(doc, [wide]).meta.aspect).toBe("16:9");
    expect(parseSkit({ ...doc, meta: { ...base.meta, aspect: "9:16" } }, [wide]).meta.aspect).toBe("9:16");
    expect(parseSkit(base, [wide]).meta.aspect).toBe("9:16");
  });

  it("stop on a plugin check error", () => expect(codes(() => compile(stamped({ label: "bad" }), [stamp]))).toContain("stamp-bad extensions.stamp.label"));

  it("report extension schema issues under extensions.<id>", () => expect(codes(() => compile(stamped({ label: "" }), [stamp]))).toEqual(["extension extensions.stamp.label"]));

  it("refuse a format the compiler wasn't given", () => {
    expect(codes(() => compile(stamped()))).toContain("unknown-format format");
    expect(codes(() => checkDraft(stamped(), { lib: library, sets, sfx: sfxLibrary, reactions, safeArea }))).toContain("unknown-format format");
  });

  it("let line-only tools read a plugin skit without the list", () => expect(skitLines(parseSkit(stamped())).length).toBeGreaterThan(0));

  it("refuse extensions for a format the skit doesn't name", () => {
    expect(codes(() => compile({ ...base, extensions: { stamp: { label: "x" } } }, [stamp]))).toEqual(["extension-format extensions.stamp"]);
  });

  it("still reject a malformed format value", () => expect(codes(() => parseSkit({ ...base, format: "Not A Slug" }))[0]).toMatch(/^.+ format$/));
});
