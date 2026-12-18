# Figure packs

A figure pack is a set of figure kinds that live **outside the engine**. A skit names the pack a figure needs, and the engine loads that pack while it renders. Adding a kind never means rebuilding the engine bundle, the Docker image or the Lambda.

```json
{ "id": "days", "kind": "tally", "pack": "explainers@1.0.0", "params": { "count": 12, "caption": "days adrift" } }
```

Built-in kinds (`docs/figures.md`) need no `pack`. A kind that isn't built in must name one, or the skit fails with `unknown figure kind`.

## The chain

```
1. Write the kind      packs/explainers/tally.tsx + tally.schema.json (+ an entry in pack.json)
2. git push            CI runs `pnpm packs publish packs/explainers --to=…`
3. Publish             builds one index.js + schemas + manifest, uploads them to
                         packs/explainers/1.0.0/   (never overwritten)
                       and adds the version's kinds to packs/index.json
4. Catalog             GET /catalog → figures: { builtin: [...], packs: [{ pack, kind, description }] }
                       (re-read from the index each minute: no restart)
5. Skit                { "pack": "explainers@1.0.0", "kind": "tally", "params": { … } }
6. Validate            POST /validate fetches the pack's schemas and checks the params like any kind
7. Render              prep fetches the pack (SHA-256 checked) into generated/packs.json;
                       the composition imports its code, registers "tally", draws
```

Publishing is still a release, but a small one: it takes seconds, it can't break the engine or another pack, and old skits keep the version they named, because published versions are immutable.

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

Inside this repo, `tsconfig.json` maps `@stickstage/pack` to `src/engine/viz/packs/authoring.ts`, so `pnpm typecheck` covers `packs/`. A separate packs repo needs the same path mapping, pointing at an installed `stickstage`.

## Commands

| Command | What |
|---|---|
| `pnpm packs build <dir>... [--out=dist/packs]` | Build into store layout locally |
| `pnpm packs publish <dir>... --to=<folder \| s3://bucket/prefix> [--endpoint=<url>]` | Build, upload and update the index. R2: `--endpoint=https://<account>.r2.cloudflarestorage.com`, with credentials from `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` |
| `pnpm packs fetch <skitId>` | Fetch the packs a skit names into `generated/packs.json` |
| `pnpm packs index` | Print the store's index |

`pnpm render` and `pnpm compile` fetch packs themselves. The render service and the Lambda fetch them during their compile stage, and so do fan-out workers.

## Where the engine finds packs

Set **`STICKSTAGE_PACK_STORE`** to the store's public base URL (`https://packs.example.com`, i.e. the bucket behind a public or custom domain) or to a local folder. It is read by `scripts/lib/tools.ts` (`PROJECT.packStore`), which the CLI, `pnpm serve` and the Lambda handler all use. Without it, skits that use only built-in kinds behave exactly as before, and a skit whose `generated/packs.json` already holds its packs still renders offline.

## The contract (`engineApi`)

Each manifest records the figure contract it was built against (`engineApi`, currently **1**: `PackDrawProps` plus the `@stickstage/pack` helpers). An engine refuses a pack built for another version in four places: the fetch, `/validate` (`figure-pack-engine`), the compile, and the code import. A mismatch fails before the render starts, never midway. `/catalog` only offers the newest version of each pack that this engine can draw. Bump `ENGINE_API` (`src/engine/viz/packs/contract.ts`) when the props or helpers change in a way an old pack would misread, then republish packs as new versions.

## Store layout

```
packs/index.json                          { schemaVersion, packs: { <name>: { latest, versions: { <ver>: { engineApi, publishedAt, kinds } } } } }
packs/<name>/<version>/manifest.json      { schemaVersion, name, version, engineApi, kinds: { <kind>: { description, schema, anchors? } }, code: { file, sha256 } }
packs/<name>/<version>/index.js           ESM, default export { engineApi, kinds: { <kind>: Drawer } }
packs/<name>/<version>/<kind>.schema.json
```

Versioned files are uploaded with `Cache-Control: immutable`, and the index with `no-cache`. The manifest goes up after the code and schemas, so a reader never sees a manifest whose files are missing.

## Why the code travels in `generated/packs.json`

Core rule 3 keeps the browser off the network during a render. Prep (Node) does the fetching: it downloads the exact version, checks the code's SHA-256 against the manifest, and writes everything into the skit folder, the same way equations land in `generated/equations.json`. `calculateMetadata` passes the packs to the composition, and `PackGate` (`src/app/skit/PackGate.tsx`) imports each pack's code from a `data:` URL, holding the frame with `delayRender` until it is in. A pack that fails to load cancels the render with the reason, and a pack figure whose pack isn't loaded throws. A missing figure never renders as a blank.

## CI for a packs repo

```yaml
# .github/workflows/figure-packs.yml
name: figure packs
on:
  push:
    branches: [main]
    paths: ["packs/**"]
# Two publishes at once could race on packs/index.json.
concurrency: figure-packs
jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm typecheck
      # Every pack folder; unchanged versions are no-ops, a changed one without a version bump fails.
      - run: pnpm packs publish packs/*/ --to=s3://${{ vars.PACK_BUCKET }}/ --endpoint=${{ vars.PACK_S3_ENDPOINT }}
        env:
          AWS_ACCESS_KEY_ID: ${{ secrets.PACK_STORE_KEY_ID }}
          AWS_SECRET_ACCESS_KEY: ${{ secrets.PACK_STORE_SECRET }}
```
