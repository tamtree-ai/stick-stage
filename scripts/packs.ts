/**
 * Figure packs (`docs/figure-packs.md`):
 *
 *   pnpm packs build <packSrcDir>... [--out=dist/packs]       pack.json + <kind>.tsx + <kind>.schema.json → store layout
 *   pnpm packs publish <packSrcDir>... --to=<dir|s3://bucket/prefix> [--endpoint=<url>]
 *                                                              build, then upload (immutable) and update packs/index.json
 *   pnpm packs fetch <skitId>                                  fetch the packs a skit names into generated/packs.json
 *   pnpm packs index                                           print the store's pack index (STICKSTAGE_PACK_STORE)
 */
import path from "node:path";
import { packIndexReader } from "../src/node";
import { buildPack } from "./lib/packBuild";
import { publishPack, storeWriter } from "./lib/packPublish";
import { isSkit, prepPacksDir } from "./lib/skit";
import { PROJECT, ROOT } from "./lib/tools";

const [cmd, ...rest] = process.argv.slice(2);
const flag = (name: string) => rest.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const args = rest.filter((a) => !a.startsWith("--"));
const usage = () => {
  console.error(
    "usage: pnpm packs build|publish <packSrcDir>... [--out=…] [--to=…] | fetch <skitId> | index",
  );
  process.exit(1);
};

switch (cmd) {
  case "build": {
    if (!args.length) usage();
    const out = flag("out") ?? path.join(ROOT, "dist/packs");
    for (const src of args) {
      const b = await buildPack(src, out);
      console.log(
        `built ${b.manifest.name}@${b.manifest.version} (${Object.keys(b.manifest.kinds).join(", ")}) → ${path.relative(process.cwd(), b.dir)}`,
      );
    }
    break;
  }
  case "publish": {
    const to = flag("to") ?? process.env.STICKSTAGE_PACK_PUBLISH_TO;
    if (!args.length || !to) usage();
    const store = storeWriter(to!, {
      endpoint: flag("endpoint") ?? process.env.STICKSTAGE_PACK_S3_ENDPOINT,
    });
    const out = flag("out") ?? path.join(ROOT, "dist/packs");
    for (const src of args) {
      const b = await buildPack(src, out);
      try {
        const r = await publishPack(b.dir, store);
        console.log(
          `${r.status === "published" ? "published" : "already published (same bytes)"}: ${r.ref} → ${store.where}`,
        );
      } catch (e) {
        console.error((e as Error).message);
        process.exit(1);
      }
    }
    break;
  }
  case "fetch": {
    const id = args[0];
    if (!id || !isSkit(id)) usage();
    await prepPacksDir(id!);
    console.log(`packs ready for ${id}`);
    break;
  }
  case "index": {
    const index = await packIndexReader(PROJECT.packStore)();
    console.log(
      index
        ? JSON.stringify(index, null, 2)
        : "no pack index (set STICKSTAGE_PACK_STORE, or nothing is published yet)",
    );
    break;
  }
  default:
    usage();
}
