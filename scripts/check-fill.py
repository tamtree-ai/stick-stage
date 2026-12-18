"""Blank-frame + collision check for any skit (owner 2026-12-06: "under no situation a page can be blank").
The rules it enforces: skills/screen-rules/SKILL.md. First written for TLT series 007 Prime Locks.

Reads repo/public/skits/<skitId>/generated/timeline.json (run `pnpm compile <skitId>` first) and
reports every run of frames where no hero picture is on screen: no non-label figure covering at least
MIN_AREA of the frame, and no cast on stage. Labels (titles, chips, notes, quotes) never count: text
only annotates a picture. Exit 1 if any run is found.

Run: pnpm check:fill <skitId> [--min=0.15]   (both counts must be 0)
"""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SKIT = next((a for a in sys.argv[1:] if not a.startswith("--")), None)
if not SKIT:
    sys.exit("usage: pnpm check:fill <skitId> [--min=0.15]")
TL = os.path.normpath(os.path.join(HERE, f"../public/skits/{SKIT}/generated/timeline.json"))
MIN_AREA = next((float(a.split("=")[1]) for a in sys.argv[1:] if a.startswith("--min=")), 0.15)
TEXT_KINDS = {"label", "headline"}
CAPTION_TOP = 0.86


def runs(flags):
    out, start = [], None
    for i, f in enumerate(flags + [False]):
        if f and start is None:
            start = i
        elif not f and start is not None:
            out.append((start, i - 1))
            start = None
    return out


def main():
    t = json.load(open(TL))
    bad_total = 0
    for sc in t["scenes"]:
        st = sc["timeline"]
        if st.get("cast"):
            continue
        n, area = st["durationInFrames"], st["width"] * st["height"]
        heroes = [f for f in st["figures"] if f["kind"] not in TEXT_KINDS and f["rect"]["w"] * f["rect"]["h"] / area >= MIN_AREA]
        empty = []
        for fr in range(n):
            on = any(sp["show"]["frame"] <= fr < (sp["hide"]["frame"] if sp.get("hide") else n) for f in heroes for sp in f["spans"])
            empty.append(not on)
        for a, b in runs(empty):
            bad_total += b - a + 1
            beat = next((bt["id"] for bt in st["beats"] if bt["from"] <= a <= bt["to"]), "-")
            print(f"{sc['id']:12} frames {sc['from'] + a}-{sc['from'] + b} ({b - a + 1} f, scene-local {a}-{b}, beat {beat}): no hero picture")
    print(f"blank frames: {bad_total}")
    clashes = collisions(t)
    sys.exit(1 if bad_total or clashes else 0)


def inter(a, b):
    w = min(a["x"] + a["w"], b["x"] + b["w"]) - max(a["x"], b["x"])
    h = min(a["y"] + a["h"], b["y"] + b["h"]) - max(a["y"], b["y"])
    return max(0, w) * max(0, h)


# Conservative cap widths (em) of the faces a `headline` can use. The drawer fits a title with smaller ones
# (0.68 for the title face, 0.52 for the poster face), so a long title can still run past the frame edge
# (TLT stones, 2026-12-10: "ICE PUSHES ROCK" was clipped). This estimate errs on the wide side.
REAL_CAP = {"title": 0.78, "poster": 0.56}
FIT_CAP = {"title": 0.68, "poster": 0.52}


def title_bleeds(f, frame_w):
    """True if a landed `headline` title would reach past the left or right edge of the frame."""
    p, r = f.get("base", {}), f["rect"]
    text, face = p.get("text", ""), p.get("face", "title")
    if not text:
        return False
    size = min(r["h"] * p.get("size", 0.8), r["w"] * 0.94 / (max(1, len(text)) * FIT_CAP.get(face, 0.68)))
    half = size * REAL_CAP.get(face, 0.78) * len(text) / 2
    cx = r["x"] + r["w"] / 2
    return cx - half < 0 or cx + half > frame_w


def collisions(t, step=3):
    """Owner 2026-12-06: "everything is cropping each other". Pairs on screen together whose boxes
    overlap: picture on picture (> 12% of the smaller), text on text (any), two `headline` titles on
    screen at the same time (anywhere), a `headline` title whose text would run past the frame edge
    (`text-edge`), and anything reaching
    into the subtitle band (below CAPTION_TOP of the frame). Text over a picture is allowed only for
    the picture's own caption, so it's listed as a warning to eyeball."""
    found = set()
    for sc in t["scenes"]:
        st = sc["timeline"]
        n, H, Wd = st["durationInFrames"], st["height"], st["width"]
        figs = st["figures"]
        for fr in range(0, n, step):
            on = [f for f in figs if any(sp["show"]["frame"] <= fr < (sp["hide"]["frame"] if sp.get("hide") else n) for sp in f["spans"])]
            for f in on:
                r = f["rect"]
                if Wd > H and (r["y"] + r["h"]) / H > CAPTION_TOP and not st.get("cast"):  # subtitle band rule is for 16:9
                    found.add((sc["id"], "caption", f["id"], ""))
                if f["kind"] != "image" and (r["x"] < -1 or r["y"] < -1 or r["x"] + r["w"] > Wd + 1 or r["y"] + r["h"] > H + 1):  # bleed photos run off the frame by design
                    found.add((sc["id"], "off-frame", f["id"], ""))
                if f["kind"] == "headline" and title_bleeds(f, Wd):
                    found.add((sc["id"], "text-edge", f["id"], f["base"].get("text", "")))
            for i, a in enumerate(on):
                for b in on[i + 1:]:
                    ov = inter(a["rect"], b["rect"])
                    if not ov:
                        continue
                    ta, tb = a["kind"] in TEXT_KINDS, b["kind"] in TEXT_KINDS
                    small = min(a["rect"]["w"] * a["rect"]["h"], b["rect"]["w"] * b["rect"]["h"])
                    if ta and tb:
                        found.add((sc["id"], "text/text", a["id"], b["id"]))
                    elif not ta and not tb and "image" not in (a["kind"], b["kind"]) and ov / small > 0.12:  # bleed photos fade into the scene by design
                        found.add((sc["id"], "pic/pic", a["id"], b["id"]))
        # Owner 2026-12-09 (Nyos day 0): two kinetic titles never share the screen, not even while one flies
        # out and the next flies in ("N", ")PEOPLE" fragments). Any overlap of their on-screen spans counts.
        heads = [(f["id"], sp["show"]["frame"], (sp["hide"]["frame"] + sp["hide"].get("durationFrames", 0)) if sp.get("hide") else n)
                 for f in figs if f["kind"] == "headline" for sp in f["spans"]]
        for i, (ia, a0, a1) in enumerate(heads):
            for ib, b0, b1 in heads[i + 1:]:
                if ia != ib and a0 < b1 and b0 < a1:
                    found.add((sc["id"], "title/title", ia, ib))
    for c in sorted(found):
        print(f"{c[0]:12} {c[1]:9} {c[2]} {c[3]}")
    print(f"collisions: {len(found)}")
    return len(found)


if __name__ == "__main__":
    main()
