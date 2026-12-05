// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/loop/coverage.check.mjs
// Every case of the lab's check has a home in one module's check, and every export of the lab's LOOP object is
// exported by the module 03-rules §4.2 names for it. A new lab case or export fails here first.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";

const dir = new URL("./", import.meta.url);
const labCheck = new URL("../../../../docs/design/ledge/v1-revision-loop.check.mjs", import.meta.url);
const labFile = new URL("../../../../docs/design/ledge/v1-revision-loop.js", import.meta.url);

// App titles are double-quoted, as the lab's are, so a title with an apostrophe matches the lab's text exactly.
const titlesOf = (text) => [...text.matchAll(/^test\("(.+?)", /gm)].map((m) => m[1]);
const labTitles = titlesOf(readFileSync(labCheck, "utf8"));
const appTitles = readdirSync(dir)
  .filter((f) => f.endsWith(".check.mjs") && f !== "coverage.check.mjs")
  .flatMap((f) => titlesOf(readFileSync(new URL(f, dir), "utf8")));

/** 03-rules §4.2: every LOOP export, and the module that holds it. */
const HOME = {
  DAY: "time", MIN: "time", minutesOf: "time", keyOf: "time", msOfKey: "time", addDays: "time", mondayOf: "time", clock: "time", clockOf: "time",
  dayKey: "day-key", nextMorning: "day-key",
  profileKey: "profile-key",
  resolveAccess: "access", canStart: "access",
  openedOn: "today", today: "today",
  position: "position", daysTaken: "position",
  scores: "scores", gains: "scores", strongest: "scores", lowest: "scores",
  celebrationLine: "celebration-line",
  BEATS: "beat", beatOf: "beat",
  swapTarget: "swap-target",
  laterOptions: "later-options", typedLater: "later-options",
  notificationPlan: "notification-plan", canRemindLater: "notification-plan", MORNINGS: "notification-plan", MORNING_DAYS: "notification-plan",
  LAST_CALL_DAY: "notification-plan", EVENING_FLOOR: "notification-plan", SEQUENCE: "notification-plan", sequenceAnchor: "notification-plan",
  purchaseSequence: "notification-plan", notificationOpens: "notification-plan",
  onboardingSteps: "onboarding-steps", leftCount: "onboarding-steps", QUIZ_ADVANCE: "onboarding-steps", quizAdvances: "onboarding-steps",
  stepTogether: "setup", togetherMonths: "setup", setupComplete: "setup", typedNumber: "setup", typeTogether: "setup",
  scoreDimension: "quiz-scores", quizScores: "quiz-scores",
  rankPrograms: "rank-programs", programReason: "rank-programs", startHere: "rank-programs", nextPrograms: "rank-programs",
  analysisAccepts: "analysis", analysisFallback: "analysis",
  emailOk: "account", hiddenEmail: "account", needsConfirm: "account",
  paywallVariant: "paywall", paywallBlocks: "paywall", softOfferDue: "paywall", SOFT_OFFER_WAIT: "paywall", softOfferWait: "paywall",
  softOfferWindow: "paywall", afterPurchase: "paywall", letterOk: "paywall",
  programEndStep: "program-end", repeats: "program-end",
  monthsBetween: "me-facts", together: "me-facts", blindSpotFact: "me-facts", bandOf: "me-facts",
  stepClock: "clock", parseClock: "clock", typedClock: "clock",
};

test("the lab still has 56 cases", () => {
  assert.equal(labTitles.length, 56);
  assert.equal(new Set(labTitles).size, 56);
});

test("every lab case has a home", () => {
  const missing = labTitles.filter((t) => !appTitles.some((a) => a === t || a.startsWith(`${t} · `)));
  assert.deepEqual(missing, []);
});

test("every LOOP export has a home", async () => {
  const LOOP = createRequire(import.meta.url)(labFile.pathname);
  const names = Object.keys(LOOP);
  assert.equal(names.length, 75);
  assert.deepEqual(names.filter((n) => !(n in HOME)), [], "a LOOP export with no module in the table");
  const files = readdirSync(dir).filter((f) => f.endsWith(".ts") && f !== "types.ts");
  const mods = Object.fromEntries(await Promise.all(files.map(async (f) => [f.replace(/\.ts$/, ""), await import(new URL(f, dir).href)])));
  for (const n of names) assert.ok(n in (mods[HOME[n]] ?? {}), `${n} is not exported by ${HOME[n]}.ts`);
  // The constants carry the lab's values.
  for (const n of names.filter((k) => typeof LOOP[k] !== "function")) assert.deepEqual(mods[HOME[n]][n], LOOP[n], n);
});
