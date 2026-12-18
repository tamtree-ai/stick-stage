# Figures: diagrams, equations and images

Figures are the explanation layer for the science channel: graphs that draw themselves, vectors
that add, waves, Kepler orbits, particles, number lines, dice histograms, typeset equations and
credited NASA / ESA images. They sit on the stage next to the cast, under the same camera.

Code: `src/engine/viz/`. Lab: `pnpm render VizLab out/VizLab.mp4` (every kind, with its cues).
Watch it as video; motion is the point.

Kinds that aren't built in come from **figure packs**: a figure names one as `"pack": "explainers@1.0.0"` and the engine loads it per render, no rebuild. See `docs/figure-packs.md`.

## Where they go

A scene lists its figures (a single-scene skit puts `figures` at the top level):

```json
"figures": [
  { "id": "drop", "kind": "plot", "at": { "x": 0.5, "y": 0.27, "w": 0.88, "h": 0.22 },
    "params": { "x": [0, 2], "y": [0, 20], "xLabel": "t (s)", "series": [{ "fn": "0.5*9.8*x^2" }] } }
]
```

| Field | Meaning |
|---|---|
| `id` | Cues and anchors name it |
| `kind` | `plot`, `axes`, `vector`, `wave`, `orbit`, `particles`, `label`, `callout`, `numberline`, `scale`, `histogram`, `equation`, `image`, `progress`, `galaxy`, `burst`, `fineprint`, `molecule`, `globe`, `clock`, `growth`, `earthmoon`, `decay`, `deeptime`, `modclock`, `factor`, `lattice`, `primes`, `padlock`, `sudoku`, `calendar`, `fishing`, `city`, `doors` (and the explainer kinds below) |
| `at` | Centre `x`, `y` and size `w`, `h`, fractions of the frame |
| `params` | Per kind (below). Checked at compile with a path to the bad field |
| `states`, `state` | Named param sets (`myth`, `truth`), merged over `params`; a state may set `label` |
| `hidden` | Off until a `show` cue. Default: on from the scene start |
| `reveal` | `draw` (default), `fade`, `pop`, `none` |
| `label` | Caption, drawn as a title above the box |
| `layer` | `back` (behind the cast, default), `front`, or `screen` (over everything and fixed to the frame: a punch-in or shake doesn't move it, so an inset stays on screen) |
| `panel` | A soft card behind it, for busy sets |
| `tag` | Corner note: `"not to scale"`, `"cartoon model"` |

**Layout on a 9:16 short.** The cast's heads are around 40% down the frame. Put figures in the band
above them: `y` about 0.27, `h` ≤ 0.24. One wide figure, or two side by side (`w` 0.42 at `x`
0.27 and 0.73). The science sets (`void-1`, `lab-1`, `space-1`) use a smaller figure
height (640 px) to leave that room. A two-shot widens to keep a visible figure in frame, and a beat
that shows a figure or changes its state (or has `role: "demo"`) gets the wide shot.

## Cues

Beats change figures with `figures` cues, timed by the usual anchors:

| Cue | Does |
|---|---|
| `{ "do": "show", "id", "at", "style"? }` | Reveal it |
| `{ "do": "hide", "id", "at" }` | Fade it out. A later `show` brings it back (image → diagram → image works; the credit comes back too) |
| `{ "do": "state", "id", "state", "style": "morph" \| "strike" \| "cut" }` | Switch state. `strike` keeps the old one faded with its caption crossed out in red and draws the new one beside it |
| `{ "do": "set", "id", "params": { … }, "durationMs"? }` | Tween params: numbers interpolate (a pointer moves, `n` dice roll, a graph draws on) |

`by: "<castId>"` on `state` or `set` makes that cast member hold the prop out on the cue, so the die
in the hand and the histogram show the same event.

Anchors on figures: `look` can target `"figure:<id>"` or `"figure:<id>.<anchor>"`, and a callout's
`target` can be `"<id>.<anchor>"`. Every figure has `center`, `top`, `bottom`, `left`, `right`. An
orbit adds `star`, `perihelion`, `aphelion`; a plot `origin`; an equation each term class.

## Kinds

| Kind | Key params |
|---|---|
| `plot` / `axes` | `x`, `y` ranges, `xLabel`, `yLabel`, `grid`, `vars`; `series: [{ fn \| points, color, label, draw, fill, dashed }]`; `markers: [{ x, y?, guides, label }]` |
| `vector` | `x`, `y` ranges (square units), `vectors: [{ from, v, label, components }]`, `sum: { label, tipToTail }` |
| `wave` | `mode`: `travelling`, `sum`, `standing`, `packet`; `components: [{ amp, wavelength, period, phase }]`, `speed` |
| `orbit` | `e`, `period` (s), `sweep` (equal-time sectors), `highlight`: `perihelion` / `aphelion`, `velocity`, `trail` |
| `particles` | `count`, `seed`, `mode`: `gas` (bounces), `drift`, `still`, `fall`; `charged`, `trail`, `twinkle`, `highlight` |
| `label` / `callout` | `text`, `size`, `color`; a callout's `target` is `[fx, fy]` or `"<id>.<anchor>"` |
| `numberline` / `scale` | `min`, `max`, `step`, `log` (powers of ten), `marks`, `pointer`, `view` (zoom window) |
| `histogram` | `source`: `dice`, `two-dice`, `coin`, `normal`, `values`; `n` (animate it), `expected`, `share` |
| `equation` | `tex`, `show` (parts so far), `highlight`, `strike` (term classes) |
| `image` | `image` (id in `images.json`), `frame`: `border`, `eyepiece`, `monitor`, `none`; `from` / `to` pan and zoom |
| `progress` | Shares of a whole as one bar: `segments: [{ label, value, color, dim, ask }]`, `total` (100), `unit` (`%`), `readout` (`"{0}% read"`, shown once segment 0 has a value), `restAsk` (a `?` on the empty rest), `here: { segment, text, show }` (a "you are here ↑" chip). `dim`, `ask`, `show` are 0…1, so `set` cues tween them |
| `galaxy` | A spiral galaxy: `spin` (°/s), `speedLines` (0…1, "spins too fast" arcs), `tilt`, `caption` |
| `burst` | A supernova pop on `show`: star and rays burst, settle to a glow after `hold` s; `color` |
| `fineprint` | A wall of tiny contract text: `text` (repeated), `size`, `color`, `fill` (lines shown, animate it) |
| `molecule` | A handed (chiral) molecule in 3D: a centre atom and four coloured groups (`groups`, 4 colour slots). `turn` (°, tween it), `spin` (°/s), `tilt`, `mirror` (0…1 flips it into its mirror image). `pair` draws its mirror twin across a dashed mirror line: `twin` (0…1 fades it in), `twinTurn` (try to make it match), `match` (0…1 slides the twin on top; the groups that don't line up get red rings), `label`, `twinLabel`. Thin Lines Theory's Mirror Molecules figure |
| `globe` | A spinning Earth (orthographic, the `map` figure's coastlines): `lon` (centre longitude, tween it), `spin` (°/s, eastward), `lat` (view tilt), `night` (0…1 night side, lit from screen angle `light`), `ice` (0…1 polar caps), `melt` (0…1 meltwater dots running toward the equator), `bulge` + `bulgeAngle` (exaggerated tidal bulge), `arrow` (0…1 spin arrow), `points: [{ lon, lat, label }]` (near side only), `grid`, `molten` (0…1: 1 glowing lava, 0.5 a dark crust with glowing cracks, 0 today; tween it down to cool the young Earth). Thin Lines Theory's Lengthening Day figure |
| `clock` | A clock face: `time` in hours (tween it and the hands sweep), `speed` (hours per second), `dial` 12 or 24, `seconds`, `wedge: { from, to, color, label, fill }` (a shaded slice of the dial, e.g. the half hour a dinosaur's day was missing), `digital` ("23:59:60") under the face |
| `growth` | A shell or coral that keeps a diary: `shape` `rudist` (tall cup) or `coral` (curved horn) grows from its tip as `lines` rises toward `total`; `yearEvery` thickens every Nth line; `lens` (0…1) magnifies day and night layers; `tally` prints the count |
| `earthmoon` | The Moon's tidal brake: a small turning Earth (`spin`), the Moon at `distance` (tween it to push the Moon out) and `moonAngle` + `orbit` °/s, `bulge` dragged `lag`° ahead of the Moon, `brake` (0…1 arrows), `laser` (0…0.5 out, 0.5…1 back), `ruler` text |
| `decay` | Radioactive decay as a grid of atoms: `count`, `elapsed` (half-lives gone; tween it and atoms pop from `parent` to `child`, exactly half at 1), `seed` (which flip first), `parent`/`child` symbols, `parentName`/`childName`, `parentColor`/`childColor`, `tally` (live counts), `perHalf` + `unit` (a clock: "after 4.5 billion years"). Thin Lines Theory's Age of the Earth figure |
| `deeptime` | A timeline in years ago, now at the right: `span` (how far back, as a power of ten; tween it for a smooth zoom, 9.66 = 4.6 billion → 3.8 = 6,000), `draw` (0…1), `bands: [{ from, to, label, color }]` (coloured eras), `marks: [{ ago, label, color }]` (pins, labels alternate above and below), `nowLabel`. Ticks label themselves ("4 billion", "500 million", "2,000") |
| `modclock` | Clock maths (modular arithmetic): a dial of `hours` (12 or the toy lock's 33); `hand` in hours may run past the dial (tween it to sweep and wrap), `trail` (hours swept, glowing; "N times round" under it), `marks: [{ at, color, label }]` (ringed numbers), `center` + `sub` text, `rhythm` (0…1: the powers of `base` round the dial joined in order, the repeating pattern Shor's algorithm finds), `wall` (0…1: the dial dissolves into a wall of digits, `wallLabel`). Thin Lines Theory's Prime Locks figure |
| `factor` | Multiply vs un-multiply. `mode: "search"`: `n` (8,633) and `tries` (tween it): primes tried in order, each crossed out, the smallest factor lights and the head reads `8,633 = 89 × 97`; `meter` (a flat warmer/colder meter: a wrong guess tells you nothing). `mode: "bricks"`: `n` splits into prime bricks as `split` goes 0…1 |
| `lattice` | The post-quantum lock as lamp posts on a grid: `find` (0…1: a point drops, a line finds the nearest post), `tilt` (0…1 into depth), `fan` (0…1: many directions, `dims` text), `fog` (0…1: far posts fade; the finder goes dashed among several candidates) |
| `primes` | `mode: "sieve"`: 1…`upto` on a 10-wide grid, multiples crossed out as `fill` runs, primes glow amber. `mode: "stairs"`: the prime-counting staircase to `x` (tween it up to 100,000 to zoom out) under the smooth Li(x) curve (`curve` 0…1, `curveLabel`) |
| `padlock` | The browser padlock built of glowing digits: `open` (0…1), `rattle` (tween 0 → 1 for a shake), `primes` (0…1: the digits resolve into 2 3 5 7 11…), `digits` (0…1, else a solid body), `color` |
| `sudoku` | A valid 9×9 grid: `fill` (0…1 cells appear), `check` (0…1: rows, then columns, then boxes tint green), `seed` |
| `calendar` | A desk calendar for a news week: `days: [{ day, date, month, note, color }]` (a strip; notes appear under days reached, in the hand voice), `at` (tween it: the big page tears off day by day) |
| `fishing` | Fishing for a prime: rows of huge numbers drift; `casts` (tween it: each whole number is one drop, pull and verdict), `prime` (the cast that lands a prime), `digits`, `seed` |
| `city` | A night city: `districts` (head counts glowing over the skyline), `zoom` (0…1 into one street: windows go dark and `house` shows "?"): you know the count per district, not who lives where |
| `doors` | Two doors (`left`, `right`, `leftBehind`, `rightBehind`), `open` (−1 left … 1 right), `middle` (0…1 a lit corridor between them with `middleLabel`) |
| `taiga` | Series 008 (Tunguska). A top-down forest flattened outward from one point: `blast` (0…1, tween it: the front spreads and trees inside fall away from the centre, with a shock `ring`), `keep` (radius left upright, straight under the burst) + `strip` (their crowns burn off: the "telegraph-pole forest"), `arrows` (every trunk points away), `zoom` (camera into the centre), `bog` (tween down to drain) + `stump`, `density`, `axis` (butterfly bend) |
| `airburst` | Series 008. Side view of an airburst: `ground` `forest` or `city`, `drop` (the rock streaks in from the upper left), `burst` (flash), `wave` (trees topple outward as the front arrives; those within `keep` of the centre stay up, bare; city windows blow in as glass), `arrows` (straight down at the centre, slanted outside), `height`, `label` (altitude, on a dashed line) |
| `lake` | Series 009 (Lake Nyos). `view` `valley` (night side view: a crater lake high on the left, a village down the slope; `lights` 0…1 windows still lit, going out in seeded order; `cloud` 0…1 the heavy gas spills over the rim and pours down the slope, darkening the windows it covers; `ruler` + `rulerLabel` along the floor) or `section` (the lake cut open: magma glows below; `seep` bubbles up cracks; `gas` fills the dark deep layer; `press` arrows from above; `tip` the overturn, when the layer lurches up and its fizz races to the surface; `pipe` the degassing pipe with a small steady jet). `fountain` + `fountainLabel` in both views. Hook dressing (valley): `moon`, `mist` (on the lake), `glow` (the lake turns sick green-white), `houses` (bigger, fewer, spread), `name`. Focus parts: `lake`, `village`, `rim` (valley); `magma`, `surface` (section) |
| `playa` | Series 010 (sailing stones). Racetrack Playa in perspective, filling the box: a day or night sky over brown ridges, a pale mud-cracked lake bed to the horizon, and `count` rocks, each at the end of its own trail (`move` 0…1 along the path, trail drawn behind; `trails` opacity). The hero rock sits at `heroX`/`heroY` (box fractions; match the cast's ground line) at `heroSize`. Story states: `pond` (shallow water), `ice` (windowpane ice spreading from the left), `crack` (panels), `drift` (wind drives the panels, which shove every rock on by a share `push` of its path), `wind` (0.3 a breeze, 1 a gale), `gps` (pins drop rock by rock), `night`, `sun` (arc position), `dry` (water and ice go, trails stay). Focus parts: `rock`, `trail`, `field`, `sky`. With a cast, use the `short-playa` set (floorless, `groundY` at 0.645) |
| `glacier` | Series 011 (Blood Falls). Taylor Glacier's snout from the side, filling the box: sky over the brown Dry Valleys, a white ice cliff, dark moraine, the frozen lake (the cast's ground line at 0.645) and gravel. The red stream pours from the outlet and is animated from frame 0 (stripes, splashes, ripples). `flow`, `stain`, `rust` (the red front running down from the outlet; 0 = clear water), `cut` (a wipe to a cross-section) with `channel` (glows from the lake up to the outlet), `lake`, `salt`, `iron`, `freeze` (crystals grow then dissolve), `radar` (sled + pulses), `algae` (magnifier), `sledge` + `sepia` (1911), `thermo` + `thermoLabel`, `drop`, `ask` ("?"), `nail` (rusty-nail inset). Focus parts: `outlet`, `cliff`, `base`, `channel`, `lake`, `top`, `field`. With a cast, use the `short-glacier` set |
| `causeway` | Series 012 (Giant's Causeway). Six full-frame pictures by `view`: `shore` (low over hexagon columns stepping into the sea; a big wave breaks on a 2.6 s cycle, cresting at frame 0), `legend` (sunset; `giant` silhouette, `lay` road to the horizon), `staffa` (a cliff of standing columns with a sea cave), `map` (`pins`, `route`, `rift`, `lava`, `ask`), `sheet` (top view; `cool`, `crack` cells open into hexagons, `mud` drying-mud panel), `section` (cross-section; cracks creep down). `wave` sizes the breaker. Focus parts: `wave`, `pillars`, `cliff`, `ireland`, `staffa`, `gap`, `centre`, `front`, `field`. With a cast, use the `short-causeway` set |
| `pulsar` | Series 013 (the first pulsar). Six full-frame pictures by `view`: `array` (night radio-antenna field, the ticking star with pulse rings every `period` s from t = 0 and sweeping `beams`, a chart strip whose pen jumps on each tick; `poster` shows the frame-0 tags `gap`, `nick`, `stamp` and a "?", held still while `hold` keeps the paper still), `chart` (the recorder paper close up over the dark recorder machine, dials kicking on each tick; `doodle` grows the little green man on a sticky note), `sky` (`second` source, `ask`), `collapse` (red giant → explosion → tiny core; `city` skyline for scale), `spin` (skater pulls in their arms; the ball spins up), `beams` (lighthouse sweep; `earth` blinks on each hit with a blip strip; `lighthouse`). The pulse is a ring and glow, never a white frame. Focus parts: `star`, `chart`, `field`, `first`, `second`, `core`, `pulsar`, `earth`, `centre`, `pen`, `note`. With a cast, use the `short-pulsar` set |
| `headline` | Series 009 hook. Huge kinetic title text that flies in from off screen: `text`, `from` (`left` / `right` / `top` / `bottom`), `fly` (tween 0 → 1: lands with a small overshoot), `out` (tween 0 → 1: leaves through the opposite side; hide it afterwards), `size` (fraction of the box height), `color`, `bar` (a solid bar behind it), `tilt`, `face` (`poster`: Big Shoulders Display Black, opt-in). Counts as text in `check:fill`, which also fails a title whose text would run past the frame edge (`text-edge`) |
| `line` | Explainers. `series: [{ data, color, label, dashed }]` (data `[[key, value], …]` or `"@dataset.column"`), `draw` (animate it), `y`, `zero`, `unit: { prefix, suffix, decimals }`, `span: { from, to, label }`, `events: [{ at, label }]`, `points: [{ at, label }]`, `variant`: `clean` / `bold` |
| `bars` | Explainers. Under `lettering: "modern"`: fat round-ended bars, values on the bar, the highlighted bar glows, no axis line. `series` (up to 3, grouped), `orientation`, `sort`: `none` / `asc` / `desc`, `highlight: [keys]`, `grow`, `max` (fixed scale for `set` cues), `values`, `unit`, `limit`, `variant` |
| `counter` | Explainers. A big number: `value` (a `set` cue ticks it), `from` (where the reveal ticks from), `unit`, `caption`, `group` (thousands commas; off for years), `delta: { value, unit, good: up / down }`, `color`, `variant` |
| `map` | Explainers. A world map (Natural Earth, baked in): `data` by ISO alpha-3 (`[["USA", 3.2]]` or `"@dataset.column"`) for a choropleth, `highlight: [codes]`, `points: [{ lon, lat, label }]`, `routes: [{ from, to }]` + `draw`, `bands: [{ points: [[lon, lat]…], width, color, label }]` (wide tracks, an eclipse path) slid by `bandShift` (° of longitude, tween it), `zoom`: `"world"`, a code, codes or `[lon0, lat0, lon1, lat1]` (a `set` cue on `zoom` flies there), `legend`, `unit`, `variant` |

| `flap` | The Catch (night look). A split-flap board: `value` + `unit` (a `set` cue riffles the digits) or `text`, `group` (thousands commas; off for years), `tiles` (min), `color` (`sodium` / `paper` / `ember` / `neon`), `caption` |
| `crowd` | The Catch. `count` people on `rows`; `lit` of them (seeded order, tween it) hold a lit card; `caption` |
| `stamp` | The Catch. A rubber stamp that slams in on `show`: `text`, `sub`, `color` (default `ember`), `angle` |
| `phrase` | The Catch's key-phrase card (replaces boxed captions): `lines: [{ text, color }]` (1–3), `align`, `size`, `plate` (dark backing on a day set). Put it on `layer: "screen"` |
| `prop` | The Catch. A hero object under a light cone: `prop` (`drawer`, `envelope`, `giftcard`, `till`, `ledger`, `jar`, `cups`, `coins`, `vault`, `cup`, `lostbox`, `book`, `lamp`), `open` (its motion), `strike` (ledger strike / card split / steam left), `flip` (card back / tags to `$`), `text`, `count`, `cone`, `dim` |
| `nickel` | The Catch's host (raccoon, ember hoodie, headlamp): `expr` (`smirk`, `sly`, `shock`, `grin`, `gotcha`, `shh`), `pose` (`stand`, `shh`, `point`, `sip`, `hold`, `close`), `rise` (peek up from the box bottom), `talk` (0/1, cue it with the line), `lamp`, `beam` (°), `beamLength`, `facing` |
| `maya` | Case 001's lead: `outfit` (`pyjamas`, `day`), `expr`, `pose` (`stand`, `hold`, `reach`), `talk`, `facing` |
| `evidence` | Cards pinned on the evidence wall: `items: [{ text, sub }]` (≤ 4), `lit` (tween it: pins glow, red string runs card to card) |
| `phone` | A phone note: `title`, `items` (≤ 5), `typed` (fractional = mid-typing), `done` (ticked) |

**Expressions** (`fn`, marker `x`/`y`) are a small safe language: numbers, variables (`x` and the
plot's `vars`), `+ - * / ^`, `pi`, `e`, and `sin cos tan exp ln log sqrt abs min max floor pow …`.
No `eval`. Animate a variable with a `set` cue on `vars`.

**Part of a whole → `progress`, not `histogram`.** When the values add up to a total (5 / 27 / 68 %),
one bar shows the share directly and the empty rest of the track is the part not yet explained. A
histogram is for counts and distributions. `fine-print` is the worked example.

**Colours** are theme slots: `ink`, `muted`, `accent`, `a1`…`a5`, `highlight`, `myth`, `truth`,
`paper` (or a hex). The theme follows the set: ink on light grounds, chalk on the mid-tone science
grounds. Accents keep at least 3:1 against the wall (tested).

**The physics is real.** The orbit solves Kepler's equation (the planet speeds up near the star),
waves are the actual superposition, standing waves are `2A sin kx cos ωt`, the gas bounces in
closed form, dice are seeded draws. Everything is a pure function of the frame.

## Equations

Write TeX and tag the terms a beat should point at with `\class{t-name}{…}`:

```json
{ "id": "why", "kind": "equation", "hidden": true,
  "params": { "tex": "a = \\frac{F}{m} = \\frac{\\class{t-m1}{m}\\,g}{\\class{t-m2}{m}} = \\class{t-g}{g}" } }
```

MathJax typesets it in the prepare step (Node, no fonts, no network), cached by a hash of the TeX in
`generated/cache/`, written to `generated/equations.json`. `pnpm compile` and `pnpm render` do this
themselves. `POST /validate` typesets in memory, so bad TeX is a 422 before any voice is made. The
engine never runs MathJax. On `show` the parts appear left to right; `set` cues light up
(`highlight`) or cancel (`strike`) tagged terms.

## Images (NASA, ESA, public domain)

Images are downloaded once into `public/images/` and listed in `src/data/images.json` with the
credit exactly as the source gives it, the licence, the source page and the date. Only
`nasa-pd`, `cc-by-4.0` (ESA/Webb, ESA/Hubble, museum photos), `cc-by-sa-3.0-igo`, `public-domain`
(out of copyright, e.g. a 19th-century portrait) and `cc0` load; the ESA Standard Licence
is left out until someone has read it for a monetised channel. Mark a human-made artist's
impression `"impression": true` (it is labelled on screen). AI images are never added.

While an image figure is on screen, its credit is burned in under the captions. The package step
lists it in `<name>.sources.txt`. Keep real images to about a third of a short; put them in a drawn
frame (`eyepiece`, `monitor`) so the channel still looks like itself.
