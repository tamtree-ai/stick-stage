/**
 * Figure packs (`docs/figure-packs.md`):
 *
 *   pnpm packs build [<packSrcDir>...] [--out=dist/packs]     pack.json + <kind>.tsx + <kind>.schema.json → store layout
 *   pnpm packs publish [<packSrcDir>...] [--to=<dir|s3://bucket/prefix>] [--endpoint=<url>]
 *                                                              build, then write (immutable) and update packs/index.json;
 *                                                              default target: pack-store/ (served from main)
 *   pnpm packs check [<packSrcDir>...] [--store=pack-store]    every pack's current version is published, byte for byte
 *   pnpm packs fetch <skitId>                                  fetch the packs a skit names into generated/packs.json
 *   pnpm packs index                                           print the runtime store's pack index
 */
import path from "node:path";
import { packIndexReader } from "../src/node";
import { buildPack } from "./lib/packBuild";
import { checkPack, publishPack, storeWriter } from "./lib/packPublish";
import { packSources } from "./lib/packBuild";
import { isSkit, prepPacksDir } from "./lib/skit";
import { PROJECT, ROOT } from "./lib/tools";

const [cmd, ...rest] = process.argv.slice(2);
const flag = (name: string) => rest.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const args = rest.filter((a) => !a.startsWith("--"));
const usage = () => {
  console.error(
    "usage: pnpm packs build|publish|check [<packSrcDir>...] [--out=…] [--to=…] [--store=…] | fetch <skitId> | index",
  );
  process.exit(1);
};

// No folders named → every pack under packs/.
const sources = () => (args.length ? args : packSources(path.join(ROOT, "packs")));
const PACK_STORE_DIR = path.join(ROOT, "pack-store");

switch (cmd) {
  case "build": {
    const out = flag("out") ?? path.join(ROOT, "dist/packs");
    for (const src of sources()) {
      const b = await buildPack(src, out);
      console.log(
        `built ${b.manifest.name}@${b.manifest.version} (${Object.keys(b.manifest.kinds).join(", ")}) → ${path.relative(process.cwd(), b.dir)}`,
      );
    }
    break;
  }
  case "publish": {
    const to = flag("to") ?? process.env.STICKSTAGE_PACK_PUBLISH_TO ?? PACK_STORE_DIR;
    const store = storeWriter(to, {
      endpoint: flag("endpoint") ?? process.env.STICKSTAGE_PACK_S3_ENDPOINT,
    });
    const out = flag("out") ?? path.join(ROOT, "dist/packs");
    for (const src of sources()) {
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
  case "check": {
    const store = storeWriter(flag("store") ?? PACK_STORE_DIR);
    const out = flag("out") ?? path.join(ROOT, "dist/packs");
    let bad = 0;
    for (const src of sources()) {
      const r = await checkPack((await buildPack(src, out)).dir, store);
      if (r.problem) bad++;
      console.log(r.problem ? `✗ ${r.problem}` : `✓ ${r.ref} published`);
    }
    if (bad) process.exit(1);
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
        : `no pack index at ${PROJECT.packStore?.base ?? "(store off)"}: nothing published there yet, or STICKSTAGE_PACK_STORE points elsewhere`,
    );
    break;
  }
  default:
    usage();
}
