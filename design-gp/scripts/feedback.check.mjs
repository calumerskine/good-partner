// node --test scripts/feedback.check.mjs   (from design-gp/; `npm run check`)
// The lab feedback record and its digest, as pure functions. No network, no store.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LIMITS, FeedbackError, emptyDoc, validLab, addComment, patchComment, removeComment, update } from "../src/lib/feedback/model.mjs";
import { digest } from "../src/lib/feedback/digest.mjs";

const anchor = (o = {}) => ({ sec: "states", secTitle: "Day states", secIndex: 6, kind: "shot", key: "s-today-waiting", label: "today.waiting", x: 0.4, y: 0.3, ...o });
const input = (o = {}) => ({ author: " Valentin ", body: "  The button should say Start.  ", verdict: "change", anchor: anchor(), quote: "I'm on it", context: null, parent: null, ...o });
let n = 0;
const meta = (o = {}) => ({ id: `c_${String(++n).padStart(10, "0")}`, now: "2026-12-02T10:00:00.000Z", build: "abc1234", ...o });
const refuses = (doc, fn, status = 400) => {
  const before = JSON.stringify(doc);
  assert.throws(fn, (e) => e instanceof FeedbackError && e.status === status, `expected a ${status}`);
  assert.equal(JSON.stringify(doc), before, "a refused write leaves the document as it was");
};

test("a lab is one the site hosts", () => {
  assert.ok(validLab("v1-revision", ["v1-revision", "inner-app"]));
  assert.ok(!validLab("nope", ["v1-revision"]));
  assert.ok(!validLab("../v1-revision", ["../v1-revision"]));
});

test("a root is stored trimmed and open", () => {
  const { doc, comment } = addComment(emptyDoc("v1-revision"), input(), meta());
  assert.equal(doc.comments.length, 1);
  assert.equal(comment.author, "Valentin");
  assert.equal(comment.body, "The button should say Start.");
  assert.equal(comment.status, "open");
  assert.equal(comment.build, "abc1234");
  assert.equal(comment.resolution, null);
  assert.deepEqual(comment.anchor, anchor());
});

test("an empty note needs a verdict", () => {
  const doc = emptyDoc("v1-revision");
  refuses(doc, () => addComment(doc, input({ body: "   ", verdict: null }), meta()));
  const { comment } = addComment(doc, input({ body: "", verdict: "agreed", anchor: anchor({ kind: "sec", key: "" }) }), meta());
  assert.equal(comment.verdict, "agreed");
});

test("what does not fit is refused and nothing is written", () => {
  const doc = addComment(emptyDoc("v1-revision"), input(), meta({ id: "c_root000001" })).doc;
  const reply = addComment(doc, input({ parent: "c_root000001", anchor: null, verdict: null, body: "Why?" }), meta({ id: "c_reply00001" })).doc;
  refuses(doc, () => addComment(doc, input({ body: "x".repeat(LIMITS.body + 1) }), meta()));
  refuses(doc, () => addComment(doc, input({ verdict: "maybe" }), meta()));
  refuses(doc, () => addComment(doc, input({ anchor: anchor({ kind: "pixel" }) }), meta()));
  refuses(doc, () => addComment(doc, input({ anchor: anchor({ x: 1.4 }) }), meta()));
  refuses(doc, () => addComment(doc, input({ anchor: null }), meta()), 400); // a root needs a place
  refuses(doc, () => addComment(doc, input({ author: "" }), meta()));
  refuses(doc, () => addComment(doc, input({ parent: "c_missing000", anchor: null }), meta()), 404);
  refuses(reply, () => addComment(reply, input({ parent: "c_reply00001", anchor: null }), meta())); // no reply to a reply
  refuses(doc, () => addComment(doc, input({ context: { label: "x", state: { blob: "y".repeat(LIMITS.stateBytes) } } }), meta()));
  refuses(doc, () => addComment(doc, "not an object", meta()));
});

test("long quotes and screen text are cut, not refused", () => {
  const { comment } = addComment(emptyDoc("v1-revision"), input({ quote: "q".repeat(900), context: { label: "today · waiting · action 2", text: "t".repeat(9000) }, anchor: anchor({ kind: "live", key: "" }) }), meta());
  assert.equal(comment.quote.length, LIMITS.quote);
  assert.equal(comment.context.text.length, LIMITS.text);
});

test("a reply joins its thread and carries no place", () => {
  const a = addComment(emptyDoc("v1-revision"), input(), meta({ id: "c_root000001" })).doc;
  const { comment } = addComment(a, input({ parent: "c_root000001", anchor: anchor(), verdict: null, body: "Agreed, Start it is." }), meta());
  assert.equal(comment.parent, "c_root000001");
  assert.equal(comment.anchor, null);
});

test("an edit is stamped; a resolution needs its note", () => {
  const a = addComment(emptyDoc("v1-revision"), input(), meta({ id: "c_root000001" })).doc;
  const edited = patchComment(a, "c_root000001", { body: "Say Start." }, { now: "2026-12-02T11:00:00.000Z" });
  assert.equal(edited.comment.body, "Say Start.");
  assert.equal(edited.comment.editedAt, "2026-12-02T11:00:00.000Z");
  const verdict = patchComment(a, "c_root000001", { verdict: "question" }, { now: "2026-12-02T11:00:00.000Z" });
  assert.equal(verdict.comment.editedAt, undefined);
  refuses(a, () => patchComment(a, "c_root000001", { status: "addressed" }, { now: "x" }));
  refuses(a, () => patchComment(a, "c_root000001", { status: "done" }, { now: "x" }));
  refuses(a, () => patchComment(a, "c_root000001", { body: "", verdict: null }, { now: "x" }));
  refuses(a, () => patchComment(a, "c_missing000", { body: "x" }, { now: "x" }), 404);
  const done = patchComment(a, "c_root000001", { status: "addressed", resolution: { by: "Claude", note: "The button reads Start in the lab.", ref: "spec round 1 §2" } }, { now: "2026-12-03T09:00:00.000Z" });
  assert.equal(done.comment.status, "addressed");
  assert.deepEqual(done.comment.resolution, { by: "Claude", at: "2026-12-03T09:00:00.000Z", note: "The button reads Start in the lab.", ref: "spec round 1 §2" });
  const reopened = patchComment(done.doc, "c_root000001", { status: "open" }, { now: "2026-12-03T10:00:00.000Z" });
  assert.equal(reopened.comment.status, "open");
  assert.equal(reopened.comment.resolution.note, "The button reads Start in the lab.", "the last answer stays readable after a reopen");
});

test("removing a root takes its replies", () => {
  let doc = addComment(emptyDoc("v1-revision"), input(), meta({ id: "c_root000001" })).doc;
  doc = addComment(doc, input({ parent: "c_root000001", anchor: null }), meta()).doc;
  doc = addComment(doc, input(), meta({ id: "c_root000002" })).doc;
  const after = removeComment(doc, "c_root000001").doc;
  assert.deepEqual(after.comments.map((c) => c.id), ["c_root000002"]);
  assert.throws(() => removeComment(doc, "c_missing000"), (e) => e.status === 404);
});

test("two writers at once: both notes are kept", async () => {
  let stored = { doc: emptyDoc("v1-revision"), etag: "0" };
  let raced = false;
  const driver = {
    read: async () => structuredClone(stored),
    write: async (doc, etag) => {
      if (!raced) { // someone else lands a note between this writer's read and write
        raced = true;
        stored = { doc: addComment(stored.doc, input({ author: "Calum", body: "Mine landed first." }), meta()).doc, etag: "1" };
      }
      if (etag !== stored.etag) return false;
      stored = { doc, etag: String(+stored.etag + 1) };
      return true;
    },
  };
  const out = await update(driver, (doc) => addComment(doc, input(), meta()));
  assert.equal(out.comment.author, "Valentin");
  assert.deepEqual(stored.doc.comments.map((c) => c.author), ["Calum", "Valentin"]);
});

test("a store that never settles is a 409, not a loop", async () => {
  let reads = 0;
  const driver = { read: async () => { reads++; return { doc: emptyDoc("v1-revision"), etag: "0" }; }, write: async () => false };
  await assert.rejects(update(driver, (doc) => addComment(doc, input(), meta()), 3), (e) => e.status === 409);
  assert.equal(reads, 3);
});

// ── the digest ───────────────────────────────────────────────────────────
function sample() {
  let doc = emptyDoc("v1-revision");
  const add = (o, m) => { doc = addComment(doc, input(o), meta(m)).doc; };
  add({ body: "Later section.", anchor: anchor({ sec: "open", secTitle: "For Valentin", secIndex: 12, kind: "item", key: "the-blind-spot", label: "The blind spot still takes 15 points off." }), verdict: "question" }, { id: "c_later00001" });
  add({ body: "Earlier section.", anchor: anchor({ sec: "ob-quiz", secTitle: "The questions and the free text", secIndex: 2 }) }, { id: "c_early00001" });
  add({ parent: "c_early00001", anchor: null, verdict: null, author: "Calum", body: "Do you mean every question?" }, { id: "c_reply00001" });
  add({ body: "", verdict: "agreed", anchor: anchor({ kind: "sec", key: "signoff", label: "Day states" }) }, { id: "c_signoff001" });
  add({ body: "", verdict: "agreed", anchor: anchor({ kind: "shot" }) }, { id: "c_agreed0001" }); // "Agreed" on one still is a note, not a sign-off
  add({ body: "<script>alert(1)</script>\n# not a heading", verdict: null, anchor: anchor({ sec: "gone-section", secTitle: "", secIndex: -1, kind: "shot", key: "s-removed", label: "removed.still" }) }, { id: "c_orphan0001" });
  add({ body: "On the phone.", anchor: anchor({ sec: "play", secTitle: "Play it", secIndex: 0, kind: "live", key: "", label: "onboarding · question 3 of 13" }), context: { label: "onboarding · question 3 of 13", state: { living: "separated" }, text: "When did you last…" } }, { id: "c_live000001" });
  add({ body: "Old one." }, { id: "c_done000001" });
  doc = patchComment(doc, "c_done000001", { status: "addressed", resolution: { by: "Claude", note: "Changed in the lab.", ref: "60776e5" } }, { now: "2026-12-03T09:00:00.000Z" }).doc;
  return doc;
}

test("the digest reads in page order, with what is new marked", () => {
  const md = digest(sample(), { url: "https://example.test", pulledAt: "2026-12-03T12:00:00.000Z", previousIds: ["c_later00001", "c_done000001"] });
  const at = (s) => { const i = md.indexOf(s); assert.notEqual(i, -1, `digest should contain: ${s}`); return i; };
  assert.ok(at("## Open") < at("## Signed off") && at("## Signed off") < at("## Addressed"));
  assert.ok(at("Play it") < at("The questions and the free text") && at("The questions and the free text") < at("For Valentin"), "sections follow the page");
  assert.ok(at("c_early00001") < at("c_later00001"));
  assert.match(md, /c_early00001[^\n]*NEW/);
  assert.doesNotMatch(md, /c_later00001[^\n]*NEW/);
  assert.ok(at("Do you mean every question?") > at("Earlier section."), "a reply sits under its root");
  assert.ok(at("c_signoff001") > at("## Signed off") && at("c_signoff001") < at("## Addressed"), "a sign-off is not an open thread");
  assert.ok(at("c_done000001") > at("## Addressed"));
  assert.ok(at("c_agreed0001") < at("## Signed off"));
  at("Changed in the lab."); at("onboarding · question 3 of 13"); at('"living": "separated"');
  at("c_orphan0001"); at("removed.still");
});

test("a body cannot break out of its quote", () => {
  const md = digest(sample(), { url: "u", pulledAt: "2026-12-03T12:00:00.000Z", previousIds: [] });
  assert.ok(md.includes("> <script>alert(1)</script>"));
  assert.ok(md.includes("> # not a heading"));
  assert.ok(!/^# not a heading/m.test(md));
});

test("an empty lab still gives a digest", () => {
  const md = digest(emptyDoc("v1-revision"), { url: "u", pulledAt: "2026-12-03T12:00:00.000Z", previousIds: [] });
  assert.match(md, /No notes yet/);
});
