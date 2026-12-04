// Notes pinned to a lab page by docs/design/ledge/lab-feedback.js, and read back by scripts/feedback.mjs.
// One shared key (FEEDBACK_KEY) arrives in the reviewer's link and is sent as x-feedback-key; without it
// nothing here answers. The rules are in src/lib/feedback/model.mjs, the store in store.ts.
import { randomBytes, timingSafeEqual } from "node:crypto";
import content from "@/content.json";
import { addComment, FeedbackError, patchComment, removeComment, update, validLab } from "@/lib/feedback/model.mjs";
import { driverFor } from "@/lib/feedback/store";

const LABS = content.pages.flatMap((p) => (p.href.startsWith("/lab/") ? [p.href.slice(5)] : []));
const BUILD = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || process.env.VERCEL_DEPLOYMENT_ID || "local";
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

function authorise(request: Request) {
  const key = process.env.FEEDBACK_KEY;
  if (!key) throw new FeedbackError(503, "Feedback is not set up");
  const given = Buffer.from(request.headers.get("x-feedback-key") ?? ""), want = Buffer.from(key);
  if (given.length !== want.length || !timingSafeEqual(given, want)) throw new FeedbackError(401, "This feedback link is not valid");
}
function labOf(slug: unknown) {
  if (!validLab(slug, LABS)) throw new FeedbackError(400, "Unknown lab");
  return slug;
}
async function bodyOf(request: Request): Promise<Record<string, unknown>> {
  const raw = await request.text();
  if (raw.length > 40_000) throw new FeedbackError(400, "That is too much for one note");
  try { const v = JSON.parse(raw); if (v && typeof v === "object" && !Array.isArray(v)) return v; } catch { /* falls through */ }
  throw new FeedbackError(400, "Expected a JSON object");
}
/** Every handler: check the key first, and turn a refusal into its status. */
async function handle(request: Request, fn: () => Promise<Response>) {
  try { authorise(request); return await fn(); }
  catch (e) {
    if (e instanceof FeedbackError) return json({ error: e.message }, e.status);
    console.error("feedback:", e);
    return json({ error: "The notes could not be reached. Try again in a moment." }, 500);
  }
}

export const GET = (request: Request) => handle(request, async () => {
  const lab = labOf(new URL(request.url).searchParams.get("lab"));
  const { doc } = await driverFor(lab).read();
  return json({ lab, comments: doc.comments, build: BUILD });
});

export const POST = (request: Request) => handle(request, async () => {
  const { lab, ...input } = await bodyOf(request);
  const meta = { id: `c_${randomBytes(8).toString("hex").slice(0, 10)}`, now: new Date().toISOString(), build: BUILD };
  const { comment } = await update(driverFor(labOf(lab)), (doc) => addComment(doc, input, meta));
  return json({ comment }, 201);
});

export const PATCH = (request: Request) => handle(request, async () => {
  const { lab, id, ...patch } = await bodyOf(request);
  const now = new Date().toISOString();
  const { comment } = await update(driverFor(labOf(lab)), (doc) => patchComment(doc, String(id), patch, { now }));
  return json({ comment });
});

export const DELETE = (request: Request) => handle(request, async () => {
  const q = new URL(request.url).searchParams;
  await update(driverFor(labOf(q.get("lab"))), (doc) => removeComment(doc, q.get("id") ?? ""));
  return json({ ok: true });
});
