# The skit file

This page is the field list for `skit.json`. If you are making your first video, or you are writing lines, use [the manual](manual.md) instead. Come here when you need the name of a field.

A skit is one file: `public/skits/<skitId>/skit.json` (schema: `src/engine/director/schema.ts`).
Humans write the premise and the lines. The director handles timing, listener reactions,
shots and cuts. Override it only where the joke needs something specific.

```
pnpm voice:tts <skitId>     # voices with Kokoro, on this computer (voice:say for a macOS draft)
pnpm compile <skitId>       # validate + show the director's choices (beats, cuts, punch-ins, SFX)
pnpm render <skitId>        # prep → compile → out/<date>_<kind>_<skitId>/<skitId>.mp4   (--debug burns in labels)
```

Example: `public/skits/fine/skit.json`.

## Document

```json
{
  "schemaVersion": 2,
  "meta": { "title": "Not being sarcastic" },
  "set": "office-1",
  "cast": [
    { "id": "milo", "character": "milo", "mark": "left", "seated": true },
    { "id": "june", "character": "june", "mark": "right" }
  ],
  "overlay": { "pov": "POV: your coworker says they're fine" },
  "timing": { "leadInMs": 300, "gapMs": 250, "tailMs": 700 },
  "beats": [ … ]
}
```

- **cast:** `mark` is a set mark (`left`, `center`, `right`). `facing` defaults to facing the center. Optional start state: `pose`, `expression`, `seated` (needs a seat at that mark), and `holding: { "prop": "cup" }`.
- **overlay:** `pov` shows a card at the top (hidden on face close-ups). `subtitles` defaults to `true`.
- **timing:** these are the defaults. The hook line starts 0.3 s in.

## Beats

| Field | Meaning |
|---|---|
| `id` | Also names the voice file (`voice/<id>.wav`) |
| `speaker`, `line` | A spoken beat. The line is exactly what the subtitles show |
| `silent: true`, `durationMs` | A beat with no dialog (default 900 ms): reactions, awkward pauses |
| `expression` | Speaker's expression for the line |
| `pauseBeforeMs` | Dead air before the beat (replaces the 250 ms default gap). It holds on the previous shot |
| `holdAfterMs` | Silence after the line |
| `punchline: true` | Marks the punchline. Default: the last spoken beat |
| `reaction` | Listener's expression on the last word (or in the reaction close-up after the punchline). `false` = none |
| `delivery` | Hint for the TTS in the harness ("flat", "whispered") |
| `spoken` | What the voice says when it differs from the caption (`line` "E = mc²", `spoken` "E equals m c squared") |
| `role` | The line's job: `setup`, `escalation`, `punchline`, or a `myth-flip` role (`myth` … `takeaway`, see [science-channel.md](science-channel.md)) |
| `figures` | Diagram cues: show, hide, switch state, tween ([figures.md](figures.md)) |
| `shot` | Overrides the default camera for this beat (below) |
| `actions`, `sfx`, `text` | Below |

**Anchors** (`at`) place things inside a beat: `{ "word": "fine", "occurrence": 2 }`,
`{ "ms": 400 }` (from the line start; negative reaches into the pause), or `{ "fraction": 0.5 }`.
Default: the beat start.

**Actions** (`{ "who": "june", "do": …, "at": … }`):

| `do` | Fields |
|---|---|
| `pose` | `pose` (idle, point, shrug, facepalm, arms-up, arms-crossed, think, lean-in, recoil, slump, hands-on-hips, hold-phone, sit, hold-out, hold-chest, hold-up, high-five, shove, faint, wave, thumbs-up), `durationFrames?` |
| `gag` | `gag` (`double-take`, `look-to-camera`, `spit-take`, `faint`, `slow-clap`, `walk-out`, `freeze-frame`). The compiler expands it. `spit-take` holds the cup. |
| `fall` | Stiff pose, then a tilt onto the ground. `faint` uses this. |
| `expression` | `expression` (neutral, happy, smug, sarcastic, annoyed, angry, shocked, sad, crying, cringe, confused, deadpan, skeptical, worried, embarrassed, thinking, laughing) |
| `look` | `to`: a cast id, `"camera"`, or `{ "x": 0.5, "y": 0.2 }` |
| `turn` | `facing?` (default: flip) |
| `hop`, `nod` | |
| `slideTo` | `mark`, `durationFrames?` (default 8) |
| `hold` / `putAway` / `drop` | `prop` (an id from the catalog below), `hand?` (`R` default). A sign `hold` may set `text` (one line, ≤ 24 characters). A laptop `hold` may set `screen` (≤ 3 lines, `\n` breaks, ≤ 24 characters each). `drop` lets go: most props fall, a prop marked `floats` (the balloon) rises and drifts away |
| `symbol` | `symbol` (tears, sweat, blush, anger, exclaim, question, speed-lines, spray), `durationMs?` |
| `sit` / `stand` | Needs a seat at the character's mark |

**SFX:** `{ "id": "record-scratch", "at": …, "volume": 1 }`. Sounds: `pnpm render SfxLab out/SfxLab.mp4`, or see `src/data/sfx.json`.
**Text:** `{ "type": "slam", "value": "SURE.", "at": { "word": "Sure" } }`. Subtitles hide while a slam is up, and a slam ends at the next cut.
**In-world words:** a scene `labels` entry paints one part for that scene and leaves the shared set alone. `{ "part": "board", "text": "POP QUIZ" }` is the chalkboard. `{ "part": "desk", "screen": "INBOX\n999" }` or `"part": "tv"` is a screen. A single-scene skit puts `labels` on the skit. A multi-scene skit puts them on each scene.

**Series:** `meta.series` is `{ "id", "season", "episode" }`. The post `.json` copies it so the harness can tell YouTube which episode this is. The show notes live in `src/data/series/<id>.json`. StickStage does not post.

**A thought:** `"voiceOver": true` on a cast beat. Their voice, mouth shut, italic caption.

**Music:** `"music": "room"` is the one bed. It ducks under dialog and is silent on the punchline.

**Speech motion:** omitted means on. Speakers nod on a stressed word and make one gesture. `"speechMotion": "off"` leaves the body to the actions you wrote. An authored pose, gag, fall, or prop move wins.

**Style:** `"style": "classic" | "deadpan" | "snappy" | "chaotic" | "sitcom" | "argument"`. Omitted: the series style, else classic. Numbers live in `src/data/styles/`. `argument` is for two people talking over each other: 60 ms between lines, hard cuts, more punch-ins, and `voicePace: "fast"`. A fast pace makes `skitLines` mark each line `pace: "fast"` (the voice is quicker, with under half the pauses; `deliveryFor` in `voice/phrasing.ts`), and the self-check warns on dead air over 400 ms between two lines, under 165 words a minute, a first word after 0.4 s, a line over 14 words, and a skit over the style's length.

**Cut-off line:** a line that ends on a dash (`"One was a sharing steak—"`) is interrupted: the next line comes in with no gap, in any style. A `pauseBeforeMs` on the next beat still wins.

**Verdict meter ("Who's wrong?"):** `"overlay": { "verdict": {} }` stamps WHO'S WRONG? big on frame 0, shrinks it into a header, and draws a two-colour bar under it: the left side is the first cast member (or `sides[0]`), the right the second. A beat's `"verdict": 0–100` tips the bar to that share blaming the left side when the line ends. After the punchline a comment ask ("Comment: BRAM or TESS?") pulses under the bar; keep at least 1.5 s after the punchline for it. Options: `question`, `sides`, `names` (≤ 12 characters), `start` (default 50), `ask`. The meter takes the top of the frame, so `pov` and `hook` are not drawn with it, and face shots frame below it. In a multi-scene skit it carries across scenes without the stamp. Format: `skills/whos-wrong/SKILL.md`.

**Wording:** every skit is checked for phrases that read as model-written ("fun fact", "did you know", "turns out", "imagine", "delve"… the list is `AI_PHRASES` in `qa/pace.ts`; a warning) and uncontracted speech ("do not", "it is"; info).

**Hook card:** `"overlay": { "hook": "He read the whole universe." }` shows a card from frame 0, for viewers with the sound off, and hides it when the first spoken line ends. It has no "POV:" lead. It is for myth-flip and other formats that have no POV card. A `pov` wins if both are set.

**Cold open:** `"coldOpen": "pov" | "none" | "teaser"`. `teaser` flashes the punchline reaction, then slides into beat one. A series `coldOpen` applies when the skit omits its own.

**Language:** `meta.language` is BCP 47 (default English). `i18n.<lang>` holds `lines` (by beat id), `slams`, `pov`, `cards`, and `labels`. `pnpm render <id> --lang=es` compiles that dub. Japanese, Chinese, Korean, Arabic, Hebrew, Devanagari, and Sinhala use the Noto files in `public/fonts/`.

**Workspace characters:** `characters` is a list of character documents. They resolve before the catalog and are not copied into `src/data/`. The house cast stays the six shipped faces.

**Templates** a premise can name, besides the two-handers: `explainer`, `family`, `fable`, `trio`. `pnpm new` stages them.

**A premise line may name one prop.** `"prop": "fries"` is held for that line. `"prop": "none"` puts that hand's prop away. The hand is chosen at staging: the free hand, or the left hand when the right is already holding a mic or a starting prop. A narrator line and a text-slam line do not hold anything. Phone, mic, cup, laptop, and sign are drawn in code. Every other prop is drawn from its JSON parts. `pnpm props:doc` rewrites the table.

<!-- props:doc start -->
| id | name | category | aliases |
|---|---|---|---|
| water-bottle | Water bottle | drinks | bottle, water |
| water-glass | Water glass | drinks | glass, water |
| stapler | Stapler | office | staplers |
| pizza-slice | Pizza slice | food | pizza, slice |
| camera | Camera | tech | photos |
| fries | Fries | food | chips, hot chips, french fries, fry |
| cookie | Cookie | food | biscuit, cookies |
| sign | Sign | party | placard, poster |
| book | Book | office | books |
| credit-card | Credit card | money | card, debit card |
| dice | Die | maths | die, dice cube |
| alarm-clock | Alarm clock | home | alarm, clock |
| coin | Coin | maths | coins, penny |
| ball | Ball (light) | maths | light ball, tennis ball, small ball |
| laptop | Laptop | tech | computer |
| heavy-ball | Ball (heavy) | maths | bowling ball, iron ball, cannonball, heavy |
| phone | Phone | tech | mobile, cell, cellphone, smartphone |
| chalk | Chalk | maths | chalk stick |
| receipt | Receipt | money | receipts |
| cash | Cash | money | money, bills, notes |
| pointer-stick | Pointer stick | maths | pointer, teacher's pointer |
| keys | Keys | home | key |
| protractor | Protractor | maths | angle measure |
| mic | Mic | office | microphone |
| number-card | Number card | maths | card, flash card |
| pill-bottle | Pill bottle | office | pills, medicine |
| clipboard | Clipboard | office | clip board |
| apple | Apple | food | apples |
| magnifying-glass | Magnifying glass | science | magnifier, loupe |
| bar-magnet | Bar magnet | science | magnet |
| umbrella | Umbrella | home | brolly |
| horseshoe-magnet | Horseshoe magnet | science | u magnet |
| potted-plant | Plant | home | plant, pot plant |
| battery | Battery | science | cell, aa battery |
| paper-map | Map | travel | map |
| cup | Cup | drinks | mug, coffee, tea |
| light-bulb | Light bulb | science | bulb, lightbulb |
| prism | Prism | science | glass prism |
| soda-can | Soda can | drinks | can, soda, soft drink |
| beaker | Beaker | science | glass beaker |
| folder | Folder | office | file, folders |
| flask | Flask | science | conical flask, erlenmeyer |
| takeaway-coffee | Takeaway coffee | drinks | latte, takeaway, coffee cup |
| burger | Burger | food | hamburger, cheeseburger |
| laser-pointer | Laser pointer | science | laser |
| pen | Pen | office | pens, biro |
| telescope | Telescope | science | spyglass |
| notebook | Notebook | office | notepad, journal |
| test-tube | Test tube | science | tube, vial |
| tablet | Tablet | tech | tablets |
| sandwich | Sandwich | food | sarnie, sub |
| headphones | Headphones | tech | headset, earphones |
| pencil | Pencil | office | pencils |
| fork | Fork | kitchen | forks |
| hot-dog | Hot dog | food | hotdog, sausage |
| spoon | Spoon | kitchen | spoons |
| taco | Taco | food | taco shell |
| tv-remote | TV remote | tech | remote, clicker |
| donut | Donut | food | doughnut, donuts |
| game-controller | Controller | tech | controller, gamepad, joystick |
| ice-cream-cone | Ice cream | food | ice cream, icecream, cone |
| computer-mouse | Mouse | tech | mouse |
| banana | Banana | food | bananas |
| cupcake | Cupcake | food | cake, cupcakes |
| popcorn | Popcorn | food | pop corn |
| shopping-bag | Shopping bag | money | bag, shopping |
| noodle-bowl | Noodle bowl | food | noodles, ramen, soup |
| chicken-drumstick | Drumstick | food | chicken, drumstick |
| carrot | Carrot | food | carrots |
| wallet | Wallet | money | billfold |
| croissant | Croissant | food | croissants |
| chocolate-bar | Chocolate | food | chocolate, candy bar |
| gift-box | Gift | money | present, gift |
| juice-box | Juice box | drinks | juice, juicebox |
| basketball | Basketball | sport | hoops |
| milkshake | Milkshake | drinks | shake, milk shake |
| soccer-ball | Soccer ball | sport | football, soccer |
| bubble-tea | Bubble tea | drinks | boba, bubbletea |
| trophy | Trophy | sport | cup trophy |
| energy-drink | Energy drink | drinks | energy |
| balloon | Balloon | party | balloons |
| baby-bottle | Baby bottle | drinks | bottle baby |
| flower-bouquet | Bouquet | party | flowers, bouquet |
| thermos | Thermos | drinks | vacuum flask |
| megaphone | Megaphone | party | loudspeaker, bullhorn |
| frying-pan | Frying pan | kitchen | pan, skillet |
| suitcase | Suitcase | travel | luggage, bag |
| spatula | Spatula | kitchen | turner |
| passport | Passport | travel | passports |
| whisk | Whisk | kitchen | whisks |
| ticket | Ticket | travel | tickets |
| rolling-pin | Rolling pin | kitchen | roller |
| plate | Plate | kitchen | dish, plates |
| oven-mitt | Oven mitt | kitchen | mitt, oven glove |
| calculator | Calculator | office | calc |
| ruler | Ruler | office | rulers |
| envelope | Envelope | office | letter, mail |
| id-badge | ID badge | office | badge, name tag, id |
| book-open | Open book | office | open book, reading |
| selfie-stick | Selfie stick | tech | selfie |
| charger | Charger | tech | charger cable, plug |
| power-bank | Power bank | tech | portable charger, powerbank |
| thermometer | Thermometer | tech | thermo |
| broom | Broom | home | brooms |
| mop | Mop | home | mops |
| toothbrush | Toothbrush | home | tooth brush |
| hairdryer | Hairdryer | home | dryer, hair dryer |
| hand-mirror | Hand mirror | home | mirror |
| pillow | Pillow | home | cushion |
| toilet-roll | Toilet roll | home | toilet paper, loo roll |
| spray-bottle | Spray bottle | home | spray |
| piggy-bank | Piggy bank | money | piggy, piggybank |
| shopping-basket | Basket | money | basket |
| dumbbell | Dumbbell | sport | weight, weights |
| tennis-racket | Tennis racket | sport | racket, racquet |
| yoga-mat | Yoga mat | sport | mat |
| stopwatch | Stopwatch | sport | timer |
| whistle | Whistle | sport | whistles |
| party-popper | Party popper | party | popper, cracker |
| rose | Rose | party | roses |
| small-flag | Flag | party | flag |
| sparkler | Sparkler | party | sparkler stick |
| binoculars | Binoculars | travel | binocular |
| flashlight | Flashlight | travel | torch |
| fishing-rod | Fishing rod | travel | rod, fishing |
<!-- props:doc end -->

**List reveal:** `{ "type": "list", "items": ["Our project.", "Our process."], "at": [{ "word": "Our" }, { "word": "Our", "occurrence": 2 }] }`: one anchor per item (≤ 5 items, ≤ 40 characters each). Items stack from the top of the safe area, each pops in on its anchor, and the list leaves at the next cut. The director goes `wide` for the beat so faces sit under the list.

## Narrator, cards and explainers (schema v2)

```json
"narrator": { "id": "narrator", "voice": { "provider": "…", "voiceId": "…", "say": "Reed (English (US))" }, "captionStyle": "italic" }
```

- A beat with `"speaker": "narrator"` is **voice-over**: nobody on stage mouths it, listeners don't look at it or react to it, and it has no `expression` (act it with an `expression` action on someone on stage). Actions still run under it.
- `focus` (narrator beats only) names the cast member it's about. A voice-over punchline punches in on `focus` (or lands on its slam), and `focus` gives the reaction beat. Without `focus` the camera holds the scene's shot.
- An emotion acted under voice-over gets its close-up like a silent beat's, unless the scene ends before it can hold 1 s.
- Narrator captions are italic (or `"boxed"`) in the dialog's place; post text and `.srt` say "Narrator:" (`narrator.name`).
- Self-check: `narrator-dominant` warns above 60% voice-over; skits with a narrator target 30–60 s.

**Card scenes:** `{ "id": "term", "set": "classroom-1", "card": { "kicker": "Psychologists call this the:", "title": "Endowment Effect.", "at": [{ "word": "Endowment" }, { "word": "Effect." }] }, "beats": [ … ] }`.
The set dims and the title stacks in big words (190 → 96 px, up to 3 lines; `\n` forces breaks) above the subtitles. `at` is one anchor (lines stagger 5 frames apart) or one per line, in the beat `card.beat` (default the scene's first). A card scene's cast defaults to nobody; `"cast": []` empties any scene.

Example: `public/skits/endowment-effect/skit.json` (lab: `narratorlab`). `pnpm voice:say <id> --narrator-rate=215` speeds up the dev narrator.

## Drama cues: push, light, black, score

These are optional beat fields any format can use. A skit without them compiles exactly as before. Close-ups are the ordinary `shot: { "framing": "close", "on": "…" }`. Lab: `serieslab`.

| Field | Example | What it does |
| --- | --- | --- |
| `push` | `{ "on": "dev", "factor": 1.2, "durationMs": 2400 }` | A slow push-in from `at` (default: the line start) to the beat's end, or for `durationMs`. It centres on `on`'s head, else on the shot's centre, and stops at the next cut. `factor` below 1 pulls back (never wider than the full frame). `pan` / `rise` (fractions of the frame) drift the view sideways or up at the same time, a dolly or crane; with `factor: 1` it's a pure pan. |
| `light` | `{ "mood": "tense", "fadeMs": 1200 }` | Crossfades the stage grade to a mood: `neutral`, `day`, `fluorescent`, `dusk`, `night`, `tense`, `memory`, `glow`, or the two hard ones, `lowkey` (warm key from frame left, deep falloff) and `window` (cool daylight from frame right). Those two add a soft pool of key light. The skit's or scene's `light` sets the opening mood, and a mood carries into the next scene until that scene names its own. Captions and cards are not graded. |
| `black` | `true` or `{ "at": { "word": "now" }, "fadeMs": 300 }` | Cuts (or fades) to black until the beat's end. On a scene's last beat it holds through the tail. Sound and captions carry on. |
| `score` | `{ "cue": "build", "at": { "word": "somebody" }, "fadeMs": 2000 }` | A music cue: a bed id from `music.json`, or `"stop"`. Any `score` cue switches the skit to one cued track: `music` and scene `music` become its first cues, beds crossfade over `fadeMs`, and the track ducks smoothly under every line. It isn't silenced on the punchline. |

Film framing (skit `overlay`, any format):

- `"letterbox": 2.39`: black bars to that picture aspect. The camera keeps shots inside the picture band, and two-shots drop to knees-up so heads clear the top bar.
- `"depthOfField": true`: a long lens. In face and over-the-shoulder shots the set behind the cast goes soft (more on a close than a medium).
- `"captions": { "look": "plain", "y": 0.936, "fontSize": 38 }`: film subtitles (the whole line, off-white, soft shadow, no word highlight or pop). A `plain` caption isn't clamped to the social safe area, so `y` can put it on the bottom bar.

Format plugins add their own views on top, for example the `series` format's screen inserts (rows, or a `body` for an email or message), name cards (`names`: name and role on a first appearance), countdown card and previously-on recap (`src/formats/series`, `extensions.series`). How to write and stage a drama with them: `skills/drama-series/SKILL.md`.

## What the director does by default

- **Listeners** look at the speaker, sometimes nod on longer lines, and react on the speaker's
  last word. Reactions come from `src/data/reactions.json` (speaker expression → listener expression).
- **Shots** (plan §5):
  - Open on the two-shot, and back-and-forth lines stay there.
  - The punchline gets an emotion close-up if the speaker's expression is a strong one; otherwise it gets a punch-in on its last word.
  - A silent reaction close-up of the listener follows the punchline. It's added automatically unless the next beat is already silent.
  - A strong emotion (`closeup` hint in the expression) on a silent or reaction beat shows in the two-shot first, then cuts to the face ~10 frames later and holds ≥ 1 s.
  - Budget: at most one emotion close-up per 3 s, and at least 1.5 s between punch-ins.
- **Overrides:** `"shot": { "framing": "close", "on": "milo", "at": {…}, "punchIn": { "on": "june", "at": {…} }, "shake": { "at": {…} } }`.
  Framings are `wide`, `two`, `medium`, `close`, `extreme` and `ots`; the face framings need `on`.
  `ots` (over the shoulder) also needs `over`: `{ "framing": "ots", "on": "boss", "over": "dev" }` puts `boss` on the far third
  at about a medium-close, and draws `dev` as a big, blurred, dark shoulder on the near edge (`shots/OtsShoulder.tsx`).

Errors say where the problem is, what was expected, and show an example:

```
✗ beats[2].actions[0].pose: unknown pose "shurg" (did you mean "shrug"?)
    expected: one of idle, point, shrug, …
    example:  { "who": "june", "do": "pose", "pose": "arms-crossed" }
```
