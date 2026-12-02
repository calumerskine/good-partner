// The lab feedback record and its rules, as pure functions over one document per lab.
// Plain JS so the route handler (Next), the CLI and the checks (Node) all import the same file;
// model.d.mts carries the types. Nothing here reads a clock, an env var or a store.

export const LIMITS = { body: 4000, quote: 300, author: 40, text: 1500, stateBytes: 4000, label: 200, comments: 2000 };
export const VERDICTS = ["agreed", "change", "question"];
export const STATUSES = ["open", "addressed", "declined"];
export const KINDS = ["shot", "item", "live", "panel", "sec", "page"];

export class FeedbackError extends Error {
  /** @param {number} status @param {string} message */
  constructor(status, message) { super(message); this.name = "FeedbackError"; this.status = status; }
}
const bad = (message, status = 400) => { throw new FeedbackError(status, message); };

export const emptyDoc = (lab) => ({ v: 1, lab, comments: [] });
export const validLab = (slug, labs) => typeof slug === "string" && /^[a-z0-9][a-z0-9-]{0,60}$/.test(slug) && labs.includes(slug);

const text = (v, max, what) => {
  if (v == null) return "";
  if (typeof v !== "string") bad(`${what} must be text`);
  const s = v.trim();
  if (s.length > max) bad(`${what} is longer than ${max} characters`);
  return s;
};
const cut = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const verdictOf = (v) => (v == null || v === "" ? null : VERDICTS.includes(v) ? v : bad("Unknown verdict"));
const unit = (v) => (typeof v === "number" && v >= 0 && v <= 1 ? Math.round(v * 1000) / 1000 : bad("A pin's position is a fraction of its landmark"));

function anchorOf(a) {
  if (!a || typeof a !== "object") bad("A note needs a place in the lab");
  if (!KINDS.includes(a.kind)) bad("Unknown kind of place");
  return {
    sec: cut(a.sec, 80), secTitle: cut(a.secTitle, LIMITS.label), secIndex: Number.isInteger(a.secIndex) ? a.secIndex : -1,
    kind: a.kind, key: cut(a.key, 120), label: cut(a.label, LIMITS.label), x: unit(a.x), y: unit(a.y),
  };
}
function contextOf(c) {
  if (c == null) return null;
  if (typeof c !== "object") bad("Context must be an object");
  const out = { label: cut(c.label, LIMITS.label) };
  if (c.state != null) {
    if (typeof c.state !== "object" || JSON.stringify(c.state).length > LIMITS.stateBytes) bad("The recorded state is too large");
    out.state = c.state;
  }
  if (c.text) out.text = cut(c.text, LIMITS.text);
  return out;
}

/** Add a root note or a reply. Returns a new document; the one passed in is never changed. */
export function addComment(doc, input, { id, now, build }) {
  if (!input || typeof input !== "object") bad("Expected a note");
  if (doc.comments.length >= LIMITS.comments) bad("This lab's notes are full");
  const author = text(input.author, LIMITS.author, "Your name");
  if (!author) bad("A note needs a name");
  const body = text(input.body, LIMITS.body, "The note");
  const verdict = verdictOf(input.verdict);
  if (!body && !verdict) bad("Write a note or pick a verdict");
  let parent = null, anchor = null, context = null, quote = "";
  if (input.parent != null) {
    const root = doc.comments.find((c) => c.id === input.parent);
    if (!root) bad("That thread no longer exists", 404);
    if (root.parent) bad("A reply goes on the thread, not on another reply");
    parent = root.id;
  } else {
    anchor = anchorOf(input.anchor);
    context = contextOf(input.context);
    quote = cut(input.quote, LIMITS.quote);
  }
  const comment = { id, parent, author, body, verdict, anchor, quote, context, build, createdAt: now, status: "open", resolution: null };
  return { doc: { ...doc, comments: [...doc.comments, comment] }, comment };
}

/** Change a note's words or verdict, or a thread's status. */
export function patchComment(doc, id, patch, { now }) {
  const old = doc.comments.find((c) => c.id === id);
  if (!old) bad("That note no longer exists", 404);
  if (!patch || typeof patch !== "object") bad("Expected a change");
  const next = { ...old };
  if ("body" in patch) { next.body = text(patch.body, LIMITS.body, "The note"); if (next.body !== old.body) next.editedAt = now; }
  if ("verdict" in patch) next.verdict = verdictOf(patch.verdict);
  if (!next.body && !next.verdict) bad("Write a note or pick a verdict");
  if ("status" in patch) {
    if (old.parent) bad("Only a thread has a status");
    if (!STATUSES.includes(patch.status)) bad("Unknown status");
    next.status = patch.status;
    if (patch.status !== "open") {
      const r = patch.resolution ?? {};
      const note = text(r.note, LIMITS.body, "The resolution"), by = text(r.by, LIMITS.author, "Who resolved it");
      if (!note || !by) bad("A resolved thread says who resolved it and what was done");
      next.resolution = { by, at: now, note, ref: cut(r.ref, LIMITS.label) };
    }
  }
  return { doc: { ...doc, comments: doc.comments.map((c) => (c.id === id ? next : c)) }, comment: next };
}

/** Remove a note. A root takes its replies with it. */
export function removeComment(doc, id) {
  if (!doc.comments.some((c) => c.id === id)) bad("That note no longer exists", 404);
  return { doc: { ...doc, comments: doc.comments.filter((c) => c.id !== id && c.parent !== id) } };
}

/**
 * Read, apply, write back only if nobody else wrote in between; otherwise read again and re-apply.
 * `fn(doc)` returns `{ doc, ... }`; whatever else it returns is handed back.
 */
export async function update(driver, fn, tries = 7) {
  for (let i = 0; i < tries; i++) {
    // Writers that collided once step apart before trying again, or they collide again.
    if (i) await new Promise((r) => setTimeout(r, 25 * 2 ** i * (0.5 + Math.random())));
    const { doc, etag } = await driver.read();
    const out = fn(doc);
    if (await driver.write(out.doc, etag)) return out;
  }
  throw new FeedbackError(409, "The notes were changing too fast to save this one. Try again.");
}
