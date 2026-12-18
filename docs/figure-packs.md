# Figure packs

A figure pack is a set of figure kinds that live **outside the engine**. A skit names the pack a figure needs, and the engine loads that pack while it renders. Adding a kind never means rebuilding the engine bundle, the Docker image or the Lambda.

```json
{ "id": "days", "kind": "tally", "pack": "explainers@1.0.0", "params": { "count": 12, "caption": "days adrift" } }
```

Built-in kinds (`docs/figures.md`) need no `pack`. A kind that isn't built in must name one, or the skit fails with `unknown figure kind`.

## The chain

```
1. Write the kind      packs/explainers/tally.tsx + tally.schema.json (+ an entry in pack.json)
2. Publish             `pnpm packs publish` builds one index.js + schemas + manifest into
                         pack-store/packs/explainers/1.0.0/   (never overwritten)
                       and adds the version's kinds to pack-store/packs/index.json
3. Merge to main       the source and its pack-store/ output go in one PR; `pnpm packs check`
                       (and `pnpm test`) fail if they disagree. Once merged, the pack is live:
                       the engine reads pack-store/ from main over raw GitHub
4. Catalog             GET /catalog → figures: { builtin: [...], packs: [{ pack, kind, description }] }
                       (re-read from the index each minute: no restart)
5. Skit                { "pack": "explainers@1.0.0", "kind": "tally", "params": { … } }
6. Validate            POST /validate fetches the pack's schemas and checks the params like any kind
7. Render              prep fetches the pack (SHA-256 checked) into generated/packs.json;
                       the composition imports its code, registers "tally", draws
```

Publishing is still a release, but a small one: it takes seconds, it can't break the engine or another pack, and old skits keep the version they named, because published versions are immutable. Nothing is rebuilt or redeployed: the engine bundle, the Docker images (`.dockerignore` leaves `pack-store/` out) and the Lambda never contain a pack.

## Writing a pack

```
packs/explainers/
  pack.json             { name, version, description?, kinds: { tally: { description, anchors? } } }
  tally.tsx             export default the drawer
  tally.schema.json     the params' JSON Schema (defaults applied, extra keys refused)
```

- **`description`** is what the stager LLM reads in `/catalog`. Say what the kind draws and when to pick it.
- **`anchors`** (optional): named points as fractions of the box (`"first": [0.12, 0.5]`), for `focus` cues and callouts (`"days.first"`). `center`, `top`, `bottom`, `left` and `right` always exist.
- **The drawer** is `React.FC<PackDrawProps<P>>` and gets `p` (params after the schema, states and cues), `w`, `h`, `theme`, `reveal`, `t`, `unit`, `fs`, `id`, `frame`, `fps` and `fontFamily`. It must be frame-pure, like every engine drawer: no state, no effects, no `Math.random` (use `rand`/`noise`), no `Date`, no network.
- **Imports**: only `@stickstage/pack` (`Txt`, `Arrow`, `lin`, `phase`, `pathOf`, `ticks`, `numText`, `clamp`, `lerp`, `f2`, `rand`, `randRange`, `noise`, the easings, `resolveColor`, and the types) and plain npm libraries, which get bundled. `react` and `@stickstage/pack` are not bundled: the build points them at the rendering engine's own copies. Importing `remotion` or `stickstage` fails the build.
- **Versions**: any change to a published pack is a new `version` in `pack.json`. Publishing the same version with different bytes is refused, and re-publishing identical bytes is a no-op, so a CI re-run passes.

Inside this repo, `tsconfig.json` maps `@stickstage/pack` to `src/engine/viz/packs/authoring.ts`, so `pnpm typecheck` covers `packs/`. Packs live here, next to the engine, until people outside it write packs; a separate packs repo would need the same path mapping, pointing at an installed `stickstage` that exports the authoring module.

## Commands

| Command | What |
|---|---|
| `pnpm packs build [<dir>...] [--out=dist/packs]` | Build into store layout locally |
| `pnpm packs publish [<dir>...] [--to=<folder \| s3://bucket/prefix>] [--endpoint=<url>]` | Build, write and update the index. Default target `pack-store/`. S3: `--to=s3://bucket/prefix`; R2 adds `--endpoint=https://<account>.r2.cloudflarestorage.com`; credentials from `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` |
| `pnpm packs check [<dir>...] [--store=pack-store]` | Every pack's current version is published byte for byte and listed in the index. Read-only; exits 1 otherwise |
| `pnpm packs fetch <skitId>` | Fetch the packs a skit names into `generated/packs.json` |
| `pnpm packs index` | Print the store's index |

With no folders named, `build`, `publish` and `check` take every pack under `packs/`.

`pnpm render` and `pnpm compile` fetch packs themselves. The render service and the Lambda fetch them during their compile stage, and so do fan-out workers.

## Where the engine finds packs

By default, the engine reads **this repo's `pack-store/` folder on `main`** over raw GitHub (`DEFAULT_PACK_STORE` in `src/node/packs.ts`: `https://raw.githubusercontent.com/tamtree-ai/stick-stage/main/pack-store`). The CLI, `pnpm serve` and the Lambda handler all get it through `packStoreFromEnv` (`scripts/lib/tools.ts`, `PROJECT.packStore`), so nothing needs configuring. **`STICKSTAGE_PACK_STORE`** overrides it:

| Value | Store |
|---|---|
| unset | `pack-store/` on `main` (the default) |
| `https://…` | any public base URL: an S3 or R2 bucket, or another branch's raw folder (`…/stick-stage/<branch>/pack-store`) to try packs before they merge |
| a folder path | a local store, e.g. `pack-store` for offline work |
| `off` | no store: built-in kinds only, plus packs a skit already holds in `generated/packs.json` |

raw GitHub caches files for about five minutes, so a newly merged pack can take that long to appear in `/catalog`. A skit's packs are fetched once per version and saved in its `generated/packs.json`, so renders don't keep downloading them, and a skit renders offline once they're saved. If the store can't be reached, `/catalog` still lists the built-in kinds, with a `warning`.

### Moving to S3 (only if needed)

Only worth doing if raw GitHub ever rate-limits renders. The layout is the same, so it takes one publish and one env var, with no code change:

```
pnpm packs publish --to=s3://<bucket>/       # needs a publicly readable packs/ prefix
STICKSTAGE_PACK_STORE=https://<bucket>.s3.<region>.amazonaws.com   # on the Lambda and in pnpm serve
```

In S3, versioned files are written with `Cache-Control: immutable` and the index with `no-cache`.

## The contract (`engineApi`)

Each manifest records the figure contract it was built against (`engineApi`, currently **1**: `PackDrawProps` plus the `@stickstage/pack` helpers). An engine refuses a pack built for another version in four places: the fetch, `/validate` (`figure-pack-engine`), the compile, and the code import. A mismatch fails before the render starts, never midway. `/catalog` only offers the newest version of each pack that this engine can draw. Bump `ENGINE_API` (`src/engine/viz/packs/contract.ts`) when the props or helpers change in a way an old pack would misread, then republish packs as new versions.

## Store layout

```
packs/index.json                          { schemaVersion, packs: { <name>: { latest, versions: { <ver>: { engineApi, publishedAt, kinds } } } } }
packs/<name>/<version>/manifest.json      { schemaVersion, name, version, engineApi, kinds: { <kind>: { description, schema, anchors? } }, code: { file, sha256 } }
packs/<name>/<version>/index.js           ESM, default export { engineApi, kinds: { <kind>: Drawer } }
packs/<name>/<version>/<kind>.schema.json
```

The manifest is written after the code and schemas, so a reader never sees a manifest whose files are missing. In this repo the whole layout sits under `pack-store/`.

## Why the code travels in `generated/packs.json`

Core rule 3 keeps the browser off the network during a render. Prep (Node) does the fetching: it downloads the exact version, checks the code's SHA-256 against the manifest, and writes everything into the skit folder, the same way equations land in `generated/equations.json`. `calculateMetadata` passes the packs to the composition, and `PackGate` (`src/app/skit/PackGate.tsx`) imports each pack's code from a `data:` URL, holding the frame with `delayRender` until it is in. A pack that fails to load cancels the render with the reason, and a pack figure whose pack isn't loaded throws. A missing figure never renders as a blank.

## CI

No workflow writes to `main`. The pack author publishes and commits `pack-store/` together with the source, and the checks confirm they agree:

- `pnpm packs check` rebuilds every pack and fails if its version isn't in `pack-store/`, if a published file's bytes differ (a change without a version bump), or if the index doesn't list it. `.github/workflows/ci.yml` runs it.
- `pnpm test` runs the same check (`tests/pack-store.test.ts`), so a red test also catches a forgotten publish.
