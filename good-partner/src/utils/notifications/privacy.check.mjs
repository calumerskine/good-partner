// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/notifications/privacy.check.mjs
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { COPY_FALLBACK } from "../../constants/copy/generated.ts";
import { PARTNER_WORDS, privacyProblems } from "./privacy.ts";

test("privacy: a clean line has no problem", () => {
  assert.deepEqual(privacyProblems("Your next 5 minutes are ready.", ["Showing up fully"]), []);
  assert.deepEqual(privacyProblems("Remind me at {time}", []), []);
  assert.deepEqual(privacyProblems("Early access pricing ends on {date}.", []), []);
});

test("privacy: a placeholder other than {time} or {date} is a problem", () => {
  assert.deepEqual(privacyProblems("Try {action} today", []), ["placeholder {action}"]);
  assert.deepEqual(privacyProblems("{program} is waiting", []), ["placeholder {program}"]);
});

test("privacy: a partner word is a problem, whole-word and in any case", () => {
  assert.deepEqual(privacyProblems("Your Partner will notice.", []), ['partner word "partner"']);
  assert.deepEqual(privacyProblems("Ask your wife.", []), ['partner word "wife"']);
  assert.deepEqual(privacyProblems("A partnership of two.", []), []);
  assert.deepEqual(privacyProblems("Midwifery", []), []);
  assert.equal(PARTNER_WORDS.length, 6);
  assert.ok(!PARTNER_WORDS.includes("program") && !PARTNER_WORDS.includes("stage"), "the generic words are allowed on purpose");
});

test("privacy: a name is a problem, whole-word and in any case", () => {
  assert.deepEqual(privacyProblems("Back to daily anchors tomorrow.", ["Daily anchors"]), ['name "Daily anchors"']);
  assert.deepEqual(privacyProblems("Readiness matters.", ["Ready"]), []);
  assert.deepEqual(privacyProblems("Is it (really) you?", ["(really)"]), ['name "(really)"']);
});

const LAB_DATA = new URL("../../../../docs/design/ledge/v1-revision-lab-data.js", import.meta.url);

test("privacy: the nine lines and the two action words name no program, stage or action", (t) => {
  if (!existsSync(LAB_DATA)) {
    t.skip("docs/design/ledge/v1-revision-lab-data.js is gone (it goes with the lab)");
    return;
  }
  const text = readFileSync(LAB_DATA, "utf8");
  const prefix = "const R1_DATA =";
  const data = JSON.parse(text.slice(text.indexOf(prefix) + prefix.length).trim().replace(/;\s*$/, ""));
  const names = [
    ...data.programs.map((p) => p.name),
    ...data.programs.flatMap((p) => p.stages.map((s) => s.theme)),
    ...data.actions.map((a) => a.t),
  ].filter((n) => typeof n === "string" && n.trim());
  assert.ok(names.length > 100, `only ${names.length} names`);
  const n = COPY_FALLBACK.today.notifications;
  const r = COPY_FALLBACK.paywall.reminders;
  const lines = [n.morning, n.reminder, n.evening, n.stillHere, r.day1, r.day3, r.day7, r.day30, r.launchEnding, n.eveningDidIt, n.eveningNotToday];
  for (const line of lines) assert.deepEqual(privacyProblems(line, names), [], line);
});
