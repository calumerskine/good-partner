// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/me/me-model.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { COPY_FALLBACK as copy } from "../../constants/copy/generated.ts";
import { onboardingProfilePatch } from "../../hooks/onboarding-patch.ts";
import { longDate } from "../../utils/content/format.ts";
import { fill } from "../../utils/fill.ts";
import { position } from "../../utils/loop/position.ts";
import { scores as scoresOf } from "../../utils/loop/scores.ts";
import { togetherMonths } from "../../utils/loop/setup.ts";
import {
  chartLabel,
  identityHeading,
  identityLine,
  fillAround,
  ME_MAX_TOGETHER_MONTHS,
  meModel,
  notificationLine,
  signOutLoses,
  thisWeekCount,
} from "./me-model.ts";

const ORDER = ["presence", "expression", "initiative", "resilience", "curiosity", "reliability"];
const NAMES = { presence: "Presence", expression: "Expression", initiative: "Initiative", resilience: "Resilience", curiosity: "Curiosity", reliability: "Reliability" };
/** Two bands with a gap between them (50 to 59 has none), so the name-alone line is reachable. */
const BANDS = [
  { min: 0, max: 49, label: "low", copy: "is where to start" },
  { min: 60, max: 100, label: "high", copy: "is a strength" },
];
const DIMENSIONS = ORDER.map((id) => ({ id, name: NAMES[id], description: "", bands: BANDS }));
const BASELINE = { presence: 42, expression: 38, initiative: 51, resilience: 60, curiosity: 55, reliability: 47 };
const STEPS = { perAction: 1, completionBonus: 5 };
const KEY = "2026-12-08"; // a Tuesday
const EMAIL = { via: "email", email: "sam@example.com", confirmed: true, hidden: false };

/** A ready input: the quiz result as baseline and scores, nothing done. */
const input = (o = {}) => ({
  status: "ready",
  scores: BASELINE,
  baseline: BASELINE,
  key: KEY,
  sinceKey: KEY,
  completions: [],
  focus: "expression",
  living: "cohabitants",
  months: 72,
  blindspot: null,
  settings: { morning: "09:00", evening: "20:00", morningChangedOn: null, offers: false },
  account: EMAIL,
  permission: "granted",
  premium: false,
  entLoading: false,
  letter: { text: null, sealedAt: null, openedAt: null },
  dimensions: DIMENSIONS,
  target: 5,
  ...o,
});
const model = (o) => meModel(input(o), copy);
const timeOf = (months, sinceKey = KEY, key = KEY) => identityLine({ living: null, months, sinceKey, key }, copy);

test("#42, #51: the chain. The quiz result as F4 writes it, through F2's scores, shows six points in config order", () => {
  const baseline = onboardingProfilePatch(
    { scores: BASELINE, blindspot: "expression", living: "cohabitants", state: "strained", togetherMonths: 76, freeText: null, programId: 2 },
    { baselineScores: null },
  ).baselineScores;
  const scores = scoresOf({ baseline, completions: [], steps: STEPS, completedPrimaries: [] });
  const m = model({ scores, baseline });
  assert.equal(m.kind, "full");
  assert.deepEqual(m.graph.points.map((p) => p.id), ORDER);
  for (const p of m.graph.points) assert.equal(p.score, BASELINE[p.id]);
});

test("#42, #51: the gate. Empty only for null scores; low or zero scores are full; a missing dimension is the error state", () => {
  assert.equal(model({ scores: null, baseline: null }).kind, "empty");
  const zeros = Object.fromEntries(ORDER.map((d) => [d, 0]));
  assert.equal(model({ scores: zeros, baseline: zeros }).kind, "full");
  assert.equal(model({ scores: { ...zeros, presence: 40, expression: 30 }, baseline: zeros }).kind, "full");
  assert.equal(model({ scores: { ...zeros, presence: 40 }, baseline: zeros }).kind, "full");
  const { curiosity, ...missing } = BASELINE;
  void curiosity;
  // Stored keys that do not match the config's ids: never "no scores", never a throw at render.
  assert.doesNotThrow(() => model({ scores: missing, baseline: missing }));
  const m = model({ scores: missing, baseline: missing });
  assert.equal(m.kind, "error");
  assert.equal(m.graph, null);
  assert.equal(model({ scores: { ...BASELINE, presence: NaN } }).kind, "error");
  // The account foot stays reachable in the error state.
  assert.equal(m.signOutLoses, false);
});

test("loading and error come from the status first", () => {
  assert.equal(model({ status: "loading", scores: null }).kind, "loading");
  assert.equal(model({ status: "error" }).kind, "error");
});

test("empty: the three figures are the dash, no graph, no lines, no letter row", () => {
  const m = model({
    scores: null,
    baseline: null,
    completions: [{ dayKey: KEY }],
    letter: { text: "x", sealedAt: "2026-12-06T12:00:00Z", openedAt: "2026-12-07T12:00:00Z" },
  });
  assert.deepEqual(m.stats, {
    done: copy.me.kept.empty,
    week: copy.me.kept.empty,
    weekParts: { before: "", value: copy.me.kept.empty, after: "" },
    focus: null,
    focusName: copy.me.kept.empty,
  });
  assert.equal(m.graph, null);
  assert.deepEqual(m.insights, []);
  assert.equal(m.letterRow, null);
});

test("gains and the ghost: nothing moved, nothing shown; one action on expression shows +1 and the quiz outline", () => {
  const still = model();
  assert.deepEqual(still.graph.gains, {});
  assert.equal(still.graph.ghost, null);
  const scores = scoresOf({ baseline: BASELINE, completions: [{ dimension: "expression" }], steps: STEPS, completedPrimaries: [] });
  const moved = model({ scores });
  assert.deepEqual(moved.graph.gains, { expression: 1 });
  assert.deepEqual(moved.graph.ghost, BASELINE);
});

test('"120 years": ten years stored as 120 months reads 10 years, never 120; the units by size', () => {
  const months = togetherMonths({ years: 10, months: 0 });
  assert.equal(months, 120);
  assert.equal(timeOf(months), fill(copy.me.kept.yearsTogether, { n: 10 }));
  assert.notEqual(timeOf(months), fill(copy.me.kept.yearsTogether, { n: 120 }));
  assert.equal(timeOf(11), fill(copy.me.identity.monthsTogether, { n: 11 }));
  assert.equal(timeOf(1), fill(copy.me.identity.monthTogether, { n: 1 }));
  assert.equal(timeOf(12), fill(copy.me.kept.yearTogether, { n: 1 }));
  assert.equal(timeOf(851), fill(copy.me.kept.yearsTogether, { n: 70 })); // 70 years 11 months
});

test("time together grows with the calendar: 11 months given a month ago reads 1 year", () => {
  assert.equal(timeOf(11, "2026-11-08", KEY), fill(copy.me.kept.yearTogether, { n: 1 }));
});

test('"120 years": months past the server\'s bound print no time part; the living label stands alone', () => {
  assert.equal(ME_MAX_TOGETHER_MONTHS, 1200);
  const line = (months) => identityLine({ living: "ldr", months, sinceKey: KEY, key: KEY }, copy);
  assert.equal(line(1440), copy.me.kept.living.ldr);
  assert.equal(line(null), copy.me.kept.living.ldr);
  assert.equal(line(0), copy.me.kept.living.ldr);
  assert.equal(line(1200), fill(copy.me.identity.identityLine, { living: copy.me.kept.living.ldr, together: fill(copy.me.kept.yearsTogether, { n: 100 }) }));
  assert.equal(identityLine({ living: null, months: null, sinceKey: null, key: KEY }, copy), null);
  assert.equal(timeOf(72), fill(copy.me.kept.yearsTogether, { n: 6 }));
});

test("identityHeading: Apple's relay names Apple; a real address shows; a guest has none", () => {
  const h = (a) => identityHeading(a, copy);
  const signedApple = fill(copy.me.account.signedInWith, { provider: copy.me.account.providerApple });
  assert.equal(h({ via: "apple", email: "x7k2m9qd4f@privaterelay.appleid.com", confirmed: true, hidden: true }), signedApple);
  assert.equal(h({ via: "apple", email: "sam@icloud.com", confirmed: true, hidden: false }), "sam@icloud.com");
  assert.equal(h(EMAIL), "sam@example.com");
  assert.equal(h({ via: "apple", email: null, confirmed: true, hidden: false }), signedApple);
  assert.equal(h({ via: "google", email: null, confirmed: true, hidden: false }), fill(copy.me.account.signedInWith, { provider: copy.me.account.providerGoogle }));
  assert.equal(h({ via: "guest", email: null, confirmed: false, hidden: false }), null);
  assert.equal(h(null), null);
});

test("confirm and signOutLoses: an unconfirmed email confirms; it and a guest lose the account on sign-out", () => {
  const unconfirmed = { ...EMAIL, confirmed: false };
  const guest = { via: "guest", email: null, confirmed: false, hidden: false };
  assert.equal(model({ account: unconfirmed }).confirm, true);
  for (const a of [EMAIL, guest, { via: "apple", email: "a@b.co", confirmed: true, hidden: false }]) assert.equal(model({ account: a }).confirm, false);
  assert.equal(signOutLoses(unconfirmed), true);
  assert.equal(signOutLoses(guest), true);
  assert.equal(signOutLoses(EMAIL), false);
  assert.equal(signOutLoses({ via: "apple", email: null, confirmed: true, hidden: false }), false);
  assert.equal(signOutLoses({ via: "google", email: "g@x.co", confirmed: true, hidden: false }), false);
});

test("signOutOthers: offered to an account that can be signed in elsewhere, never to a guest or an unconfirmed claim (ruling 30)", () => {
  const unconfirmed = { ...EMAIL, confirmed: false };
  const guest = { via: "guest", email: null, confirmed: false, hidden: false };
  assert.equal(model({ account: EMAIL }).signOutOthers, true);
  assert.equal(model({ account: { via: "apple", email: null, confirmed: true, hidden: true } }).signOutOthers, true);
  assert.equal(model({ account: { via: "google", email: "g@x.co", confirmed: true, hidden: false } }).signOutOthers, true);
  assert.equal(model({ account: unconfirmed }).signOutOthers, false);
  assert.equal(model({ account: guest }).signOutOthers, false);
  assert.equal(model({ account: null }).signOutOthers, false);
});

test("thisWeekCount: from Monday, across runs, and the same as position's thisWeek", () => {
  const monday = "2026-12-07";
  assert.equal(thisWeekCount([{ dayKey: "2026-12-06" }], monday), 0); // a Sunday before a Monday key
  const earlier = [{ slot: 20, dayKey: "2026-12-07", dimension: "presence" }, { slot: 19, dayKey: "2026-12-04", dimension: "presence" }];
  const current = [{ slot: 1, dayKey: "2026-12-07", dimension: "presence" }, { slot: 2, dayKey: KEY, dimension: "presence" }];
  assert.equal(thisWeekCount([...earlier, ...current], KEY), 3);
  const run = { programId: 2, enrolledOn: "2026-12-07", sequence: [], completions: current };
  const pos = position({ view: { kind: "pending" }, run, key: KEY, target: 5, earlier });
  assert.equal(thisWeekCount([...earlier, ...current], KEY), pos.thisWeek);
  const m = model({ completions: [...earlier, ...current], target: null });
  assert.equal(m.stats.done, "4");
  assert.equal(m.stats.week, fill(copy.me.progress.statThisWeekValue, { n: 3, target: 5 }));
  // The lab sets the count at 26 Black and the rest (" of 5") at 15 Bold: the model hands the two apart.
  assert.deepEqual(m.stats.weekParts, { before: "", value: "3", after: " of 5" });
});

test("fillAround splits a template around one placeholder and fills the rest", () => {
  assert.deepEqual(fillAround("{n} of {target}", "n", { n: 3, target: 5 }), { before: "", value: "3", after: " of 5" });
  assert.deepEqual(fillAround("Week: {n}/{target}", "n", { n: 2, target: 7 }), { before: "Week: ", value: "2", after: "/7" });
  // No placeholder: the whole line is the figure, nothing set small.
  assert.deepEqual(fillAround("{target} max", "n", { n: 1, target: 5 }), { before: "", value: "5 max", after: "" });
});

test("insights: strongest and lowest by score, ties in config order; bands or the name; the blind spot", () => {
  const scores = { presence: 61, expression: 44, initiative: 54, resilience: 63, curiosity: 44, reliability: 58 };
  const rows = model({ scores }).insights;
  assert.equal(rows.length, 2);
  assert.deepEqual(rows.map((r) => [r.id, r.label]), [["resilience", copy.me.kept.strongest], ["expression", copy.me.kept.grow]]);
  assert.equal(rows[0].line, fill(copy.me.progress.insightLine, { dimension: "Resilience", band: "is a strength" }));
  const gap = model({ scores: { ...scores, resilience: 64, presence: 55, reliability: 55, initiative: 56 } });
  assert.equal(gap.insights[0].line, fill(copy.me.progress.insightLine, { dimension: "Resilience", band: "is a strength" }));
  const inGap = model({ scores: { presence: 55, expression: 52, initiative: 53, resilience: 54, curiosity: 56, reliability: 51 } });
  assert.equal(inGap.insights[0].line, "Curiosity"); // 56 falls in the bands' gap: the name alone
  const match = model({ scores, blindspot: "curiosity" }).insights[2];
  assert.equal(match.label, copy.me.kept.blindSpot);
  assert.equal(match.line, fill(copy.me.kept.blindSpotMatch, { picked: "Curiosity", lowest: "Curiosity" })); // tied with the lowest
  const differ = model({ scores, blindspot: "presence" }).insights[2];
  assert.equal(differ.line, fill(copy.me.kept.blindSpotDiffer, { picked: "Presence", lowest: "Expression" }));
});

test("morning sub: From tomorrow morning only on the day of the change", () => {
  const sub = (on) => model({ settings: { morning: "07:30", evening: "20:00", morningChangedOn: on, offers: false } }).morning;
  assert.deepEqual(sub(KEY), { value: "7:30", sub: copy.me.settings.morningFromTomorrow });
  assert.equal(sub("2026-12-07").sub, copy.me.settings.morningSub);
  assert.equal(sub("2026-12-09").sub, copy.me.settings.morningSub);
  assert.equal(sub(null).sub, copy.me.settings.morningSub);
  assert.deepEqual(model().evening, { value: "20:00", sub: copy.me.settings.eveningSub });
});

test("offers: live only when granted; the line under the settings by permission", () => {
  const offers = (permission, on) => model({ permission, settings: { morning: "09:00", evening: "20:00", morningChangedOn: null, offers: on } }).offers;
  assert.deepEqual(offers("granted", true), { on: true, inert: false });
  assert.deepEqual(offers("granted", false), { on: false, inert: false });
  for (const p of ["denied", "undetermined"]) for (const on of [true, false]) assert.deepEqual(offers(p, on), { on: false, inert: true });
  assert.equal(notificationLine("undetermined"), "turnOn");
  assert.equal(notificationLine("denied"), "openSettings");
  assert.equal(notificationLine("granted"), null);
});

test("the letter row: only once opened; its date is the day it was sealed", () => {
  const sealedAt = "2026-12-06T12:00:00Z";
  assert.equal(model({ letter: { text: "x", sealedAt, openedAt: null } }).letterRow, null);
  assert.equal(model({ letter: { text: null, sealedAt: null, openedAt: null } }).letterRow, null);
  assert.deepEqual(model({ letter: { text: "x", sealedAt, openedAt: "2026-12-20T12:00:00Z" } }).letterRow, {
    date: fill(copy.today.programEnd.letterDate, { date: "6 December" }),
  });
  assert.equal(longDate(sealedAt), "6 December");
});

test("Manage, the subscriber line and Pro wait for the entitlements", () => {
  const settled = model({ premium: true });
  assert.deepEqual([settled.manage, settled.subscriberWarning, settled.pro], [true, true, true]);
  const loading = model({ premium: true, entLoading: true });
  assert.deepEqual([loading.manage, loading.subscriberWarning, loading.pro], [false, false, false]);
  const free = model({ premium: false });
  assert.deepEqual([free.manage, free.subscriberWarning, free.pro], [false, false, false]);
});

test("chartLabel: every dimension with its score, up n only where it grew", () => {
  const points = ORDER.map((id) => ({ id, name: NAMES[id], score: BASELINE[id] }));
  const label = chartLabel(points, { expression: 2 }, copy);
  for (const p of points) assert.ok(label.includes(fill(copy.me.kept.chartValueA11y, { name: p.name, score: p.score })), p.id);
  assert.ok(label.includes(fill(copy.me.progress.chartValueGainA11y, { name: "Expression", score: 38, n: 2 })));
  assert.equal(label.split(", up").length, 2);
  assert.ok(label.startsWith(copy.me.kept.chartA11y.split("{values}")[0]));
});
