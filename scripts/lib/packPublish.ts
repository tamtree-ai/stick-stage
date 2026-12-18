/**
 * Publish a built pack version to the pack store, then add it to `packs/index.json`.
 *
 * A published version is never overwritten: re-publishing the same bytes is a no-op (so a CI re-run
 * passes), different bytes under the same version are refused. Files go up schemas → code →
 * manifest, so a reader never sees a manifest whose code is missing; the index is written last.
 *
 * Target: a folder, or `s3://bucket/prefix` (AWS S3, or Cloudflare R2 with `--endpoint` /
 * `STICKSTAGE_PACK_S3_ENDPOINT`; credentials from the usual AWS environment).
 */
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import fs from "node:fs";
import path from "node:path";
import {
  cmpSemver,
  PACK_INDEX_PATH,
  PackIndexSchema,
  PackManifestSchema,
  packDir,
  type PackIndex,
} from "../../src/engine/core";

export type StoreWriter = {
  where: string;
  read: (rel: string) => Promise<Buffer | undefined>;
  write: (rel: string, body: Buffer, type: string, immutable: boolean) => Promise<void>;
};

export const storeWriter = (
  target: string,
  o: { endpoint?: string; region?: string } = {},
): StoreWriter => {
  const s3 = /^s3:\/\/([^/]+)\/?(.*)$/.exec(target);
  if (!s3) {
    const root = path.resolve(target);
    return {
      where: root,
      read: async (rel) =>
        fs.existsSync(path.join(root, rel)) ? fs.readFileSync(path.join(root, rel)) : undefined,
      write: async (rel, body) => {
        fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
        fs.writeFileSync(path.join(root, rel), body);
      },
    };
  }
  const [, bucket, prefixRaw] = s3;
  const prefix = prefixRaw ? `${prefixRaw.replace(/\/+$/, "")}/` : "";
  const client = new S3Client({
    region: o.region ?? process.env.AWS_REGION ?? "auto",
    ...(o.endpoint ? { endpoint: o.endpoint } : {}),
  });
  return {
    where: target,
    read: async (rel) => {
      try {
        const r = await client.send(new GetObjectCommand({ Bucket: bucket, Key: prefix + rel }));
        return Buffer.from(await r.Body!.transformToByteArray());
      } catch (e) {
        if (
          (e as { name?: string }).name === "NoSuchKey" ||
          (e as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode === 404
        )
          return undefined;
        throw e;
      }
    },
    write: async (rel, body, type, immutable) => {
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: prefix + rel,
          Body: body,
          ContentType: type,
          // Versioned files never change; the index must be re-read.
          CacheControl: immutable ? "public, max-age=31536000, immutable" : "no-cache",
        }),
      );
    },
  };
};

const TYPES: Record<string, string> = {
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
};

/** The files of a built version whose bytes differ from (or are missing in) the store's copy. */
const changedFiles = async (builtDir: string, store: StoreWriter, dir: string, files: string[]) => {
  const out: string[] = [];
  for (const f of files) {
    const have = await store.read(`${dir}/${f}`);
    if (!have || !have.equals(fs.readFileSync(path.join(builtDir, f)))) out.push(f);
  }
  return out;
};

export type CheckResult = { ref: string; problem?: string };

/**
 * Read-only: is this built version in the store with the same bytes, and listed in the index?
 * `pnpm packs check` runs it over every pack in `packs/` against `pack-store/`.
 */
export const checkPack = async (builtDir: string, store: StoreWriter): Promise<CheckResult> => {
  const manifest = PackManifestSchema.parse(
    JSON.parse(fs.readFileSync(path.join(builtDir, "manifest.json"), "utf8")),
  );
  const ref = `${manifest.name}@${manifest.version}`;
  const dir = packDir(manifest.name, manifest.version);
  if (!(await store.read(`${dir}/manifest.json`)))
    return { ref, problem: `${ref} is not published: run \`pnpm packs publish\`` };
  const files = [
    ...new Set(Object.values(manifest.kinds).map((k) => k.schema)),
    manifest.code.file,
  ];
  const changed = await changedFiles(builtDir, store, dir, ["manifest.json", ...files]);
  if (changed.length)
    return {
      ref,
      problem: `${ref} differs from its published copy (${changed.join(", ")}): published versions are immutable, bump "version" in pack.json and publish`,
    };
  const raw = await store.read(PACK_INDEX_PATH);
  const index = raw ? PackIndexSchema.parse(JSON.parse(raw.toString("utf8"))) : undefined;
  if (!index?.packs[manifest.name]?.versions[manifest.version])
    return {
      ref,
      problem: `${ref} is missing from ${PACK_INDEX_PATH}: run \`pnpm packs publish\``,
    };
  return { ref };
};

export type PublishResult = { ref: string; status: "published" | "unchanged" };

export const publishPack = async (
  builtDir: string,
  store: StoreWriter,
  now = new Date(),
): Promise<PublishResult> => {
  const manifestBytes = fs.readFileSync(path.join(builtDir, "manifest.json"));
  const manifest = PackManifestSchema.parse(JSON.parse(manifestBytes.toString("utf8")));
  const ref = `${manifest.name}@${manifest.version}`;
  const dir = packDir(manifest.name, manifest.version);

  const existing = await store.read(`${dir}/manifest.json`);
  const files = [
    ...new Set(Object.values(manifest.kinds).map((k) => k.schema)),
    manifest.code.file,
  ];
  if (existing) {
    const changed = await changedFiles(builtDir, store, dir, ["manifest.json", ...files]);
    if (changed.length)
      throw new Error(
        `${ref} is already published with different content (${changed.join(", ")}). Published versions are immutable: bump "version" in pack.json.`,
      );
  } else {
    for (const f of files)
      await store.write(
        `${dir}/${f}`,
        fs.readFileSync(path.join(builtDir, f)),
        TYPES[path.extname(f)]!,
        true,
      );
    await store.write(`${dir}/manifest.json`, manifestBytes, TYPES[".json"]!, true);
  }

  // Index: add this version (also on a re-run, in case the first run died before this write).
  const raw = await store.read(PACK_INDEX_PATH);
  const index: PackIndex = raw
    ? PackIndexSchema.parse(JSON.parse(raw.toString("utf8")))
    : { schemaVersion: 1, packs: {} };
  const entry = (index.packs[manifest.name] ??= { latest: manifest.version, versions: {} });
  const listed = entry.versions[manifest.version];
  if (!listed) {
    entry.versions[manifest.version] = {
      engineApi: manifest.engineApi,
      publishedAt: now.toISOString(),
      kinds: Object.fromEntries(
        Object.entries(manifest.kinds).map(([k, v]) => [k, { description: v.description }]),
      ),
    };
    entry.latest = Object.keys(entry.versions).sort(cmpSemver).at(-1)!;
    await store.write(
      PACK_INDEX_PATH,
      Buffer.from(`${JSON.stringify(index, null, 2)}\n`),
      TYPES[".json"]!,
      false,
    );
  }
  return { ref, status: existing && listed ? "unchanged" : "published" };
};
