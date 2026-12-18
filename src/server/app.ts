/**
 * The render service: routes over the job queue. `createService` returns a `node:http` server
 * that isn't listening yet; `scripts/serve.ts` reads the environment and starts it.
 *
 *   GET    /healthz                  liveness + tools (no auth)
 *   GET    /sets                     set catalog (id, description, tags, seated marks) for premise writers
 *   GET    /catalog                  characters, sets, templates, expressions, props, figure kinds (built-in + pack index) + the registry's content version
 *   POST   /write/prompt            { mode: "draft", brief } | { mode: "revise", skit, note } → the model's prompt
 *   POST   /validate                 { premise } | { skit } | { reply, brief } | { reply, skit } → skit + lines + verdict
 *   POST   /render                   multipart skit + voice + audio files → 202 job
 *   POST   /prepare                  same body; prep only, returns the prepared voice
 *   GET    /jobs/:id                 job status
 *   GET    /jobs/:id/events          server-sent events of the same payloads
 *   GET    /jobs/:id/files/:name     an output (mp4, srt, txt, manifest, sheet, cover, thumbnail, voice)
 *   DELETE /jobs/:id                 cancel
 */
import http from "node:http";
import path from "node:path";
import { buildCatalog, catalogFigures, FIGURE_KINDS, setCatalog } from "../engine/core";
import { castNotes } from "../data";
import { fetchPacks, PackError, packIndexReader, type Project } from "../node";
import { requireBearer } from "./auth";
import { HttpError, readForm, readJson, router, type Ctx } from "./http";
import { JOB_ID, jobPublic, type Job, type JobQueue } from "./jobs";
import { parseSubmission, writeSubmission } from "./submit";
import { packRefsInBody, projectCatalogVersion, validate } from "./validate";
import { writePrompt } from "./write";

export type ServiceOptions = {
  project: Project;
  queue: JobQueue;
  /** Bearer token; `undefined` turns auth off (local dev only). */
  token: string | undefined;
  /** Extra fields for `/healthz` (tool paths, versions). */
  health?: () => Record<string, unknown>;
  limits?: { jsonBytes?: number; uploadBytes?: number };
};

const MB = 1024 * 1024;
/** Keep-alive comment on an idle event stream, well inside common 30–60 s read timeouts. */
const SSE_PING_MS = 15_000;

/** A job as the API shows it: output files become download URLs. */
export const jobView = (job: Job) => {
  const pub = jobPublic(job);
  return {
    ...pub,
    outputs: pub.outputs && Object.fromEntries(Object.entries(pub.outputs).map(([k, o]) => [k, { url: `/jobs/${job.id}/files/${k}`, type: o.type, bytes: o.bytes, name: path.basename(o.file) }])),
  };
};

export const createService = (o: ServiceOptions) => {
  const auth = requireBearer(o.token);
  const r = router();
  const jsonLimit = o.limits?.jsonBytes ?? 2 * MB;
  // Room for a 12-minute explainer's narration as 44.1 kHz WAV.
  const uploadLimit = o.limits?.uploadBytes ?? 300 * MB;

  const jobOf = (ctx: Ctx) => {
    const id = ctx.params.id!;
    const job = JOB_ID.test(id) ? o.queue.get(id) : undefined;
    if (!job) throw new HttpError(404, "job-not-found", `no job ${id}`);
    return job;
  };

  r.get("/healthz", () => ({ json: { ok: true, queue: o.queue.depth(), catalogVersion: projectCatalogVersion(o.project), ...o.health?.() } }));

  r.get("/sets", () => ({ json: { sets: setCatalog(o.project.sets) } }));

  const catalog = buildCatalog(o.project);
  // Figure kinds are read from the pack index on each request (cached a minute), so a published pack
  // reaches the stager without a restart. `version` stays the registry's: a skit pins pack versions itself.
  const packIndex = packIndexReader(o.project.packStore);
  r.get("/catalog", async () => {
    let index;
    let packWarning: string | undefined;
    try {
      index = await packIndex();
    } catch (e) {
      packWarning = `pack index unavailable: ${(e as Error).message}`;
    }
    return { json: { ...catalog, figures: { ...catalogFigures(FIGURE_KINDS, index), ...(packWarning ? { warning: packWarning } : {}) } } };
  });

  r.post("/write/prompt", async ({ req }) => ({ json: writePrompt(o.project, await readJson(req, jsonLimit), castNotes) }));

  r.post("/validate", async ({ req }) => {
    const body = await readJson(req, jsonLimit);
    // Pack schemas first (the check is synchronous); a pack the store doesn't have is the client's error.
    let packs;
    try {
      packs = await fetchPacks(o.project.packStore, { figures: packRefsInBody(body).map((pack) => ({ pack })) }, { code: false });
    } catch (e) {
      if (e instanceof PackError) throw new HttpError(e.code === "pack-store" ? 502 : 422, e.code, e.message);
      throw e;
    }
    return { json: validate(o.project, body, castNotes, packs) };
  });

  const accept = async (req: Ctx["req"], mode?: "prepare") => {
    const submission = await parseSubmission(await readForm(req, uploadLimit));
    if (mode) submission.options.mode = mode;
    const { id, dir } = o.queue.reserve();
    try {
      writeSubmission(dir, submission);
    } catch (e) {
      o.queue.discard(id);
      throw e;
    }
    return { status: 202 as const, json: jobView(o.queue.enqueue(id, submission.options, submission.warnings)) };
  };

  r.post("/render", async ({ req }) => accept(req));
  r.post("/prepare", async ({ req }) => accept(req, "prepare"));

  r.get("/jobs/:id", (ctx) => ({ json: jobView(jobOf(ctx)) }));

  r.get("/jobs/:id/events", (ctx) => {
    const job = jobOf(ctx);
    return {
      sse: async (res) => {
        const write = (j: Job) => {
          res.write(`data: ${JSON.stringify(jobView(j))}\n\n`);
          if (j.status === "succeeded" || j.status === "failed" || j.status === "cancelled") res.end();
        };
        write(job);
        if (res.writableEnded) return;
        const unsub = o.queue.subscribe(job.id, write);
        // Events only fire when the job moves, and a final render sits in one stage for
        // minutes; a comment line keeps clients' read timeouts from calling that a dead link.
        const ping = setInterval(() => res.writableEnded || res.write(": ping\n\n"), SSE_PING_MS);
        await new Promise<void>((resolve) => res.on("close", resolve));
        clearInterval(ping);
        unsub();
      },
    };
  });

  r.get("/jobs/:id/files/:name", (ctx) => {
    const job = jobOf(ctx);
    const out = job.outputs?.[ctx.params.name!];
    if (!out) throw new HttpError(404, "file-not-found", `job ${job.id} has no output "${ctx.params.name}"${job.status !== "succeeded" ? ` (status: ${job.status})` : ""}`);
    return { file: { path: path.join(o.queue.dirOf(job.id), out.file), type: out.type, name: path.basename(out.file) } };
  });

  r.delete("/jobs/:id", async (ctx) => ({ json: jobView((await o.queue.cancel(jobOf(ctx).id))!) }));

  return http.createServer((req, res) => void r.handle(req, res, (ctx) => ctx.url.pathname !== "/healthz" && auth(ctx.req)));
};
