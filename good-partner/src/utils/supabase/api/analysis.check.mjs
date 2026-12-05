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
import { callerOk, parseInput } from "../../../../../supabase/functions/results-analysis/input.ts";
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
