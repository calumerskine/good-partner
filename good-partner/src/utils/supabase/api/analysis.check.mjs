// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/supabase/api/analysis.check.mjs
// The edge function's rules (10 §5.3): its `accepts` agrees with F2's, the M §3.9 rule, the input it takes, the
// prompt, who may call it, and no Anthropic key anywhere in the app.
import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { accepts } from "../../../../../supabase/functions/results-analysis/accept.ts";
import { ALL_PER_DAY, ASIDE_MS, MIN_MODEL_MS, MODEL_BUDGET_MS, modelTimeLeft, PER_USER_PER_DAY, slotOf, verifiedOf } from "../../../../../supabase/functions/results-analysis/cap.ts";
import { callerOf, callerOk, parseInput } from "../../../../../supabase/functions/results-analysis/input.ts";
import { SYSTEM_PROMPT, userMessage } from "../../../../../supabase/functions/results-analysis/prompt.ts";
import { analysisAccepts } from "../../loop/analysis.ts";

const NAMES = [
  "Showing up fully",
  "Getting through this",
  "Saying it out loud",
  "Taking ownership",
  "Staying curious",
  "Someone they can count on",
  "Warmth under pressure",
  "Going further together",
];

// Round 2 §2.2.
const STUBS = [
  "You follow through, and it shows: what you say and what you do line up. Where your answers get quieter is the asking. You know their routines better than what is on their mind lately.",
  "Things are hard right now, and your answers say you have kept showing up anyway: you still do what you said you would. What gets harder is staying steady once a conversation turns tense.",
  "You are still curious about them, and that is worth a lot. What has gone quiet is saying things out loud: the thanks, the compliment, the small I love you. It is felt, just not heard.",
];
const FALLBACK = "Your strongest area is {top}. {dimension} is where you have the most room to grow.";
const FALLBACK_HARD = "Things are hard right now. Your strongest area is {top}.";
const fill = (t, top, dimension) => t.replace("{top}", top).replace("{dimension}", dimension);
const PERSONAS = [
  ["Reliability", "Curiosity"],
  ["Reliability", "Resilience"],
  ["Curiosity", "Expression"],
];
const words = (n) => `${"word ".repeat(n - 2)}end. Two.`;

const CORPUS = [
  // The lab check's analysis test.
  "You follow through, and it shows. Where your answers get quieter is the asking. Small questions, asked daily, will close the gap.",
  "Your program starts with Curiosity. Reliability is already a strength.",
  "We have picked the right Programme for you. Reliability is already a strength.",
  "Program E is built around Curiosity. Reliability is already a strength.",
  "You would do well with PROGRAM E. Reliability is already a strength.",
  "Staying curious suits you. Reliability is already a strength.",
  "One sentence is not enough.",
  "One. Two. Three. Four.",
  "Your Curiosity score is 41. That is the place to start.",
  "Curiosity is low — start there. Reliability is a strength.",
  ...STUBS,
  ...PERSONAS.flatMap(([top, dim]) => [fill(FALLBACK, top, dim), fill(FALLBACK_HARD, top, dim)]),
  words(59),
  words(60),
  words(61),
  "Just one sentence here.",
  "One sentence. Two sentences.",
  "One. Two. Three.",
  "One. Two. Three. Four.",
  "You show up — every time. That counts.",
  "You show up – every time. That counts.",
  "You show up 3 times a week. That counts.",
  "Your Programme suits you. That counts.",
  "You would love warmth UNDER pressure. That counts.",
  "   You show up. That counts.   ",
  "",
];

test("agreement: the function's accepts equals F2's analysisAccepts on the whole corpus", () => {
  for (const names of [NAMES, []]) {
    for (const text of CORPUS) {
      assert.equal(accepts(text, names), analysisAccepts(text, names), `${names.length} names: ${JSON.stringify(text)}`);
    }
  }
});

test("the rule as M §3.9 states it, on the function's copy", () => {
  assert.equal(accepts(words(61), NAMES), false);
  assert.equal(accepts("Curiosity is low — start there. Reliability is a strength.", NAMES), false);
  assert.equal(accepts("You show up 3 times a week. That counts.", NAMES), false);
  assert.equal(accepts("Your program fits you. That counts.", NAMES), false);
  assert.equal(accepts("Staying curious suits you. Reliability is already a strength.", NAMES), false);
  for (const s of STUBS) assert.equal(accepts(s, NAMES), true, s);
});

const ANSWERS = Array.from({ length: 13 }, (_, i) => ({
  question: `How often do you ask about their day, question ${i + 1}?`,
  answer: "Sometimes",
  dimension: i === 12 ? null : "curiosity",
}));
const STRAINED = {
  scores: { presence: 52, expression: 40, initiative: 47, resilience: 31, curiosity: 55, reliability: 78 },
  state: "strained",
  living: "cohabitants",
  freeText: "I want us to laugh again like we used to.",
  answers: ANSWERS,
  blindSpot: "expression",
  togetherMonths: 76,
  primary: "resilience",
  top: "reliability",
  fallback: "Things are hard right now. Your strongest area is Reliability.",
  programNames: NAMES,
  timeoutMs: 4000,
};

test("parseInput: a full valid input parses; unknown keys are ignored", () => {
  const p = parseInput({ ...STRAINED, extra: "ignored" });
  assert.ok(p);
  assert.equal(p.state, "strained");
  assert.equal(p.answers.length, 13);
  assert.equal("extra" in p, false);
  assert.equal("timeoutMs" in p, false);
  assert.ok(parseInput({ ...STRAINED, freeText: null, blindSpot: null, togetherMonths: 0 }));
});

test("parseInput: each field out of bounds is null", () => {
  const { reliability: _gone, ...five } = STRAINED.scores;
  const bad = [
    { scores: five },
    { scores: { ...STRAINED.scores, curiosity: 101 } },
    { state: "healthy" },
    { living: "together" },
    { freeText: "x".repeat(1001) },
    { answers: [...ANSWERS, ANSWERS[0]] },
    { answers: [{ question: "q", answer: "a", dimension: "kindness" }] },
    { blindSpot: "kindness" },
    { togetherMonths: -1 },
    { togetherMonths: 1201 },
    { togetherMonths: 1.5 },
    { primary: "kindness" },
    { fallback: "" },
    { programNames: Array(21).fill("x") },
  ];
  for (const patch of bad) assert.equal(parseInput({ ...STRAINED, ...patch }), null, JSON.stringify(patch).slice(0, 80));
  assert.equal(parseInput(null), null);
  assert.equal(parseInput({}), null);
  assert.equal(parseInput([]), null);
});

test("prompt: no em dash in the system prompt", () => {
  assert.equal(SYSTEM_PROMPT.includes("—"), false);
});

test("prompt: the user message carries what the model needs", () => {
  const m = userMessage(parseInput(STRAINED));
  assert.ok(m.includes("State: strained"));
  assert.ok(m.includes("<their_words>I want us to laugh again like we used to.</their_words>"));
  for (const a of ANSWERS) assert.ok(m.includes(`${a.question} : ${a.answer}`));
  for (const n of NAMES) assert.ok(m.includes(n), n);
  assert.ok(m.includes("Together for: 6 years and 4 months"));
  const none = userMessage(parseInput({ ...STRAINED, freeText: null }));
  assert.equal(none.includes("<their_words>"), false);
  assert.ok(none.includes("They wrote nothing in their own words."));
});

const b64url = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const token = (payload) => `Bearer ${b64url({ alg: "HS256", typ: "JWT" })}.${b64url(payload)}.c2ln`;

test("callerOk: only a signed-in user, a guest included", () => {
  assert.equal(callerOk(token({ role: "anon", iss: "supabase-demo" })), false);
  assert.equal(callerOk(token({ role: "authenticated", sub: "u1", is_anonymous: true })), true);
  assert.equal(callerOk(token({ role: "authenticated", sub: "" })), false);
  assert.equal(callerOk(token({ role: "service_role" })), false);
  assert.equal(callerOk(null), false);
  assert.equal(callerOk(""), false);
  assert.equal(callerOk("Bearer not-a-jwt"), false);
  assert.equal(callerOk("Bearer a.%%%.c"), false);
  assert.equal(callerOk(`Bearer ${b64url({})}.bm90IGpzb24.c2ln`), false);
});

test("callerOf: the bearer token and its subject, for the same callers callerOk lets in", () => {
  const t = token({ role: "authenticated", sub: "u1", is_anonymous: true });
  assert.deepEqual(callerOf(t), { token: t.slice("Bearer ".length), sub: "u1" });
  assert.equal(callerOf(token({ role: "anon" })), null);
  assert.equal(callerOf(token({ role: "authenticated", sub: "" })), null);
  assert.equal(callerOf(null), null);
});

// ── Code review 10, findings 2 and 8; ruling 18 ──

test("the cap is ruling 18's: 5 model calls a user a day, 500 in all a day", () => {
  assert.equal(PER_USER_PER_DAY, 5);
  assert.equal(ALL_PER_DAY, 500);
});

test("verifiedOf: only the auth server's own user, with the token's subject, is the caller", () => {
  assert.equal(verifiedOf(200, { id: "u1", is_anonymous: true }, "u1"), "ok");
  // A token the auth server will not take: hand-made, unsigned, expired or of a deleted user.
  assert.equal(verifiedOf(401, { code: "bad_jwt" }, "u1"), "refused");
  assert.equal(verifiedOf(403, { code: "user_not_found" }, "u1"), "refused");
  // A signed token of another user than the payload the gateway was shown cannot be: refuse it all the same.
  assert.equal(verifiedOf(200, { id: "u2" }, "u1"), "refused");
  // The auth server could not be asked or answered oddly: not known, so no model call.
  assert.equal(verifiedOf(0, null, "u1"), "unknown");
  assert.equal(verifiedOf(500, { msg: "down" }, "u1"), "unknown");
  assert.equal(verifiedOf(200, null, "u1"), "unknown");
  assert.equal(verifiedOf(200, { id: 7 }, "u1"), "unknown");
  assert.equal(verifiedOf(200, "u1", "u1"), "unknown");
});

test("slotOf: only a plain true grants a model call; a full count or an unread one is the fallback", () => {
  assert.equal(slotOf(200, true), "granted");
  assert.equal(slotOf(200, false), "capped");
  // The table is not there yet (the pending SQL not applied), the key is missing, the database is down.
  assert.equal(slotOf(404, { code: "PGRST202" }), "unread");
  assert.equal(slotOf(401, { code: "PGRST301" }), "unread");
  assert.equal(slotOf(500, { code: "XX000" }), "unread");
  assert.equal(slotOf(0, null), "unread");
  assert.equal(slotOf(200, "true"), "unread");
  assert.equal(slotOf(200, null), "unread");
  assert.equal(slotOf(200, [true]), "unread");
});

test("modelTimeLeft: the model gets what is left of 3.5 s, and is skipped below about 1 s (re-review N4)", () => {
  assert.equal(MODEL_BUDGET_MS, 3500);
  assert.equal(MIN_MODEL_MS, 1000);
  assert.equal(ASIDE_MS, 1000);
  assert.equal(modelTimeLeft(0), 3500);
  assert.equal(modelTimeLeft(800), 2700);
  assert.equal(modelTimeLeft(2500), 1000);
  assert.equal(modelTimeLeft(2501), null);
  assert.equal(modelTimeLeft(4000), null);
  // Before the count: room for the count's own request too, so a call that would be skipped is not counted.
  assert.equal(modelTimeLeft(1500, ASIDE_MS), 2000);
  assert.equal(modelTimeLeft(1501, ASIDE_MS), null);
  assert.equal(modelTimeLeft(-5), 3500);
});

const FN_DIR = fileURLToPath(new URL("../../../../../supabase/functions/results-analysis/", import.meta.url));

test("the function asks who the caller is and takes a slot before the model, and never logs the token", () => {
  const src = readFileSync(join(FN_DIR, "index.ts"), "utf8");
  const verify = src.indexOf("verifiedOf(");
  const slot = src.indexOf("slotOf(");
  const model = src.indexOf("messages.create(");
  assert.ok(verify > 0 && slot > verify && model > slot, "verify, then slot, then model");
  const before = src.indexOf("modelTimeLeft(");
  const rpc = src.indexOf("take_analysis_call");
  assert.ok(before > verify && before < rpc, "the time left is judged before the count is taken");
  assert.ok(src.slice(slot, model).includes("modelTimeLeft("), "and again before the model, for its timeout");
  assert.ok(!/timeout:\s*3500/.test(src), "the model's timeout is what is left, not a fixed 3.5 s");
  assert.ok(src.includes("PER_USER_PER_DAY") && src.includes("ALL_PER_DAY"), "the two constants are passed");
  assert.ok(!/log\([^)]*token/i.test(src), "no token in a log line");
});

test("the cap migration: counted per user and per day, reachable by the service role only", () => {
  const sql = readFileSync(fileURLToPath(new URL("../../../../../supabase/migrations/20261205000002_analysis_calls.sql", import.meta.url)), "utf8");
  assert.match(sql, /create table if not exists private\.analysis_calls\b/);
  assert.match(sql, /create table if not exists private\.analysis_call_days\b/);
  assert.match(sql, /references auth\.users\(id\) on delete cascade/);
  assert.match(sql, /function public\.take_analysis_call\(p_user uuid, p_per_user integer, p_all integer\)/);
  assert.match(sql, /security definer/);
  assert.match(sql, /set search_path = ''/);
  assert.match(sql, /revoke execute on function public\.take_analysis_call\(uuid, integer, integer\) from public, anon, authenticated;/);
  assert.match(sql, /grant execute on function public\.take_analysis_call\(uuid, integer, integer\) to service_role;/);
});

test("no Anthropic key in the app", () => {
  const root = fileURLToPath(new URL("../../../../", import.meta.url));
  const self = fileURLToPath(import.meta.url);
  const SKIP = new Set(["node_modules", ".expo", "ios", "android", ".git"]);
  const hits = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      if (SKIP.has(name)) continue;
      const p = join(dir, name);
      const st = statSync(p);
      if (st.isDirectory()) walk(p);
      else if (st.isFile() && st.size < 2_000_000 && p !== self) {
        const s = readFileSync(p, "utf8");
        if (s.includes("ANTHROPIC")) hits.push(relative(root, p));
      }
    }
  };
  walk(root);
  assert.deepEqual(hits, []);
});
