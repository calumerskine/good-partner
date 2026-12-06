// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/onboarding/flow.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { onboardingSteps, QUIZ_ADVANCE } from "../../utils/loop/onboarding-steps.ts";
import { OPEN_TEXT, QUESTIONS13 } from "./check-fixture.mjs";
import {
  canContinue,
  canGoBack,
  decodeSaved,
  encodeSaved,
  firstGap,
  footLinkTone,
  flowReducer,
  fresh,
  hudFor,
  maxYearsOf,
  resolveStep,
  resumeAt,
  stepId,
} from "./flow.ts";

const steps = onboardingSteps([...QUESTIONS13, OPEN_TEXT]);
const ctx = { steps, questions13: QUESTIONS13, maxYears: 70 };
const at = (kind, n = 0) => steps.findIndex((s) => s.kind === kind && (s.kind !== "question" || s.index === n));
const allAnswers = Object.fromEntries(QUESTIONS13.map((q) => [q.key, q.options[1].value]));
const setUp = { living: "cohabitants", state: "drifting", years: 2, months: 3 };
const flow = (o = {}) => ({ ...fresh(), ...o });
const run = (s, ...events) => events.reduce((x, e) => flowReducer(ctx, x, e), s);

test("the list is the 20 steps, and the count reads 15 on Setup and 1 on the last question", () => {
  assert.equal(steps.length, 20);
  const left = (i) => hudFor(ctx, flow({ ...setUp, i })).top?.left;
  assert.equal(left(at("setup")), 15);
  assert.equal(left(at("intro")), 14);
  assert.equal(left(at("question", 12)), 1);
  assert.equal(left(at("text")), 0);
});

test("1. every step's id resolves back to its index", () => {
  steps.forEach((step, i) => assert.equal(resolveStep(stepId(step), steps), i, stepId(step)));
  assert.equal(stepId(steps[at("question", 0)]), "q:presence_1");
});

test("2. an old id, or none, resolves to -1", () => {
  assert.equal(resolveStep("abc123:presence_1", steps), -1);
  assert.equal(resolveStep("abc:scores", steps), -1);
  assert.equal(resolveStep("", steps), -1);
});

test("3. the saved part round-trips as an object; anything else decodes to null", () => {
  const s = flow({ ...setUp, i: at("results"), dim: "curiosity", answers: allAnswers, text: "a line", programId: 4, analysis: { key: "k", text: "t" }, moves: 9, sheet: "others", side: { kind: "signIn", from: 2 } });
  const saved = encodeSaved(s);
  assert.equal(typeof saved, "object");
  const back = decodeSaved(JSON.parse(JSON.stringify(saved)));
  for (const k of ["i", "living", "state", "years", "months", "dim", "answers", "text", "programId", "analysis"]) assert.deepEqual(back[k], s[k], k);
  assert.equal(back.v, 2);
  assert.ok(!("moves" in back) && !("sheet" in back) && !("side" in back) && !("dir" in back));
  assert.equal(decodeSaved({}), null);
  assert.equal(decodeSaved({ i: 3 }), null);
  assert.equal(decodeSaved(null), null);
  assert.equal(decodeSaved("{bad json"), null);
  assert.equal(decodeSaved({ ...saved, living: "nearby" }), null);
});

test("4. a resume lands on the saved step, or the first gap before it", () => {
  const saved = (o) => encodeSaved(flow({ ...setUp, answers: allAnswers, ...o }));
  assert.equal(resumeAt(ctx, "q:curiosity_1", saved()), at("question", 6));
  assert.equal(resumeAt(ctx, "program", saved()), at("program"));
  assert.equal(resumeAt(ctx, "account", saved()), at("account"));
  const { initiative_2: _, ...missing } = allAnswers;
  assert.equal(resumeAt(ctx, "results", saved({ answers: missing })), at("question", 5));
  assert.equal(resumeAt(ctx, "q:curiosity_1", saved({ state: null })), at("setup"));
  assert.equal(resumeAt(ctx, "abc:scores", saved()), 0);
  assert.equal(resumeAt(ctx, "welcome", saved()), 0);
  assert.equal(firstGap(ctx, { ...setUp, answers: allAnswers }), steps.length - 1);
  // Hydration takes the saved values and lands there, at rest.
  const h = run(fresh(), { type: "hydrate", stepId: "q:curiosity_1", saved: saved() });
  assert.equal(h.i, at("question", 6));
  assert.equal(h.dir, "jump");
  assert.deepEqual(h.answers, allAnswers);
  // A hydrate drops a side screen and an open sheet: neither is saved.
  const open = flow({ ...setUp, i: at("program"), sheet: "others", side: { kind: "signIn", from: at("program") } });
  const h2 = run(open, { type: "hydrate", stepId: "q:curiosity_1", saved: saved() });
  assert.equal(h2.side, null);
  assert.equal(h2.sheet, null);
});

test("5. the HUD per step", () => {
  const hud = (o) => hudFor(ctx, flow({ ...setUp, answers: allAnswers, ...o }));
  assert.equal(hud({ i: at("welcome") }).top, null);
  assert.equal(hud({ i: at("welcome") }).night, true);
  assert.equal(hud({ i: at("welcome") }).footer.link, "signIn");
  assert.equal(hud({ i: at("results") }).top, null);
  assert.equal(hud({ i: at("results") }).footer.cta, "results");
  assert.equal(hud({ i: at("program") }).footer, null);
  assert.deepEqual(hud({ i: at("program") }).top, { back: true, left: 0 });
  assert.equal(hud({ i: at("account") }).footer, null);
  // The account step has the HUD's Back (the lab's `top()`), and it is sound: the program step is before it.
  assert.deepEqual(hud({ i: at("account") }).top, { back: true, left: 0 });
  assert.equal(run(flow({ i: at("account") }), { type: "back" }).i, at("account") - 1);
  assert.deepEqual(hud({ i: at("welcome"), side: { kind: "signIn", from: 0 } }), { night: false, top: { back: true, left: 0 }, footer: null });
  assert.equal(hud({ i: at("text"), text: "" }).footer.link, "skip");
  assert.equal(hud({ i: at("text"), text: "   " }).footer.link, "skip");
  assert.equal(hud({ i: at("text"), text: "x" }).footer.link, null);
  assert.equal(hud({ i: at("text"), text: "x" }).footer.lifts, true);
  assert.equal(hud({ i: at("text"), text: "" }).footer.enabled, false);
  const setup = (o) => hudFor(ctx, flow({ i: at("setup"), ...o })).footer.enabled;
  assert.equal(setup({}), false);
  assert.equal(setup({ living: "ldr", state: "thriving" }), false);
  assert.equal(setup({ living: "ldr", state: "thriving", months: 1 }), true);
  assert.equal(setup({ living: "ldr", years: 1 }), false);
});

test("6. next on an unanswered question does nothing; on an answered one it moves once", () => {
  const q = flow({ ...setUp, i: at("question", 0) });
  assert.equal(run(q, { type: "next" }), q);
  const a = run(q, { type: "answer", key: "presence_1", value: "often" }, { type: "next" });
  assert.equal(a.i, at("question", 1));
  assert.equal(a.dir, "forward");
  assert.equal(a.moves, q.moves + 1);
  assert.equal(run(flow({ i: at("account") }), { type: "next" }).i, at("account"));
});

test("7. the one tap's guard: the step moves once, and never after Back or Continue got there first", () => {
  assert.equal(QUIZ_ADVANCE, 350);
  const q = flow({ ...setUp, i: at("question", 0), moves: 4 });
  const tap = { type: "answer", key: "presence_1", value: "often" };
  const arrival = { type: "advance", from: q.i, moves: q.moves };
  const once = run(q, tap, arrival);
  assert.equal(once.i, q.i + 1);
  // Two picks inside the 350 ms: two timers, one move.
  assert.equal(run(q, tap, { ...tap, value: "rarely" }, arrival, arrival).i, q.i + 1);
  assert.equal(run(q, tap, { type: "back" }, arrival).i, q.i - 1);
  assert.equal(run(q, tap, { type: "next" }, arrival).i, q.i + 1);
  // Opened sign-in from Welcome meanwhile: dropped.
  assert.equal(run({ ...q, side: { kind: "signIn", from: 0 } }, tap, arrival).i, q.i);
  // Answering never moves the step by itself.
  assert.equal(run(q, tap).i, q.i);
});

test("8. back: the sheet closes first; sign-in returns to where it opened; Welcome and Results stay", () => {
  const p = flow({ ...setUp, answers: allAnswers, i: at("program"), sheet: "others" });
  const closed = run(p, { type: "back" });
  assert.equal(closed.i, at("program"));
  assert.equal(closed.sheet, null);
  assert.equal(run(closed, { type: "back" }).i, at("results"));
  const signIn = run(flow({ i: at("welcome") }), { type: "signIn" });
  assert.deepEqual(signIn.side, { kind: "signIn", from: 0 });
  const back = run(signIn, { type: "back" });
  assert.equal(back.side, null);
  assert.equal(back.i, at("welcome"));
  for (const i of [at("welcome"), at("results")]) {
    const s = flow({ ...setUp, answers: allAnswers, i });
    assert.equal(run(s, { type: "back" }), s);
    assert.equal(canGoBack(ctx, s), false);
  }
  assert.equal(canGoBack(ctx, flow({ i: at("setup") })), true);
});

test("9. answers and the state clear the picked program; the time together holds its bounds", () => {
  const p = flow({ ...setUp, answers: allAnswers, programId: 4 });
  assert.equal(run(p, { type: "answer", key: "presence_1", value: "rarely" }).programId, null);
  assert.equal(run(p, { type: "relState", value: "thriving" }).programId, null);
  assert.equal(run(p, { type: "living", value: "ldr" }).programId, null);
  assert.equal(run(p, { type: "dim", id: "curiosity" }).programId, 4);
  const t = (field, value) => run(flow(), { type: "together", field, value });
  assert.equal(t("years", 71).years, 70);
  assert.equal(t("years", -1).years, 0);
  assert.equal(t("years", 12).years, 12);
  assert.equal(t("months", 12).months, 11);
  assert.equal(t("months", 12).years, 0);
  assert.equal(run(flow(), { type: "together", field: "years", value: 80 }).years, 70);
});

test("10. skip empties the text and lands on Results; next from the text trims it", () => {
  const s = flow({ ...setUp, answers: allAnswers, i: at("text"), text: "  typed  " });
  const skipped = run(s, { type: "skip" });
  assert.equal(skipped.text, "");
  assert.equal(skipped.i, at("results"));
  const next = run(s, { type: "next" });
  assert.equal(next.text, "typed");
  assert.equal(next.i, at("results"));
  assert.equal(canContinue(ctx, flow({ ...s, text: "  " })), false);
  // An incomplete quiz: the text step goes to the gap, not Results.
  const { reliability_1: _, ...missing } = allAnswers;
  assert.equal(run({ ...s, answers: missing }, { type: "next" }).i, at("question", 8));
});

test("signed in: the account step with every answer in, else Setup; nothing is cleared", () => {
  const done = flow({ ...setUp, answers: allAnswers, i: at("account"), side: { kind: "signIn", from: at("account") } });
  const a = run(done, { type: "signedIn" });
  assert.equal(a.i, at("account"));
  assert.equal(a.side, null);
  assert.deepEqual(a.answers, allAnswers);
  const early = run(flow({ side: { kind: "signIn", from: 0 } }), { type: "signedIn" });
  assert.equal(early.i, at("setup"));
  // Every answer in but the setup incomplete (no relationship state): Setup, not the account step.
  const noState = run(flow({ ...setUp, state: null, answers: allAnswers, side: { kind: "signIn", from: 0 } }), {
    type: "signedIn",
  });
  assert.equal(noState.i, at("setup"));
});

test("pick: the program changes in place and the sheet closes", () => {
  const p = run(flow({ ...setUp, answers: allAnswers, i: at("program"), sheet: "others" }), { type: "pick", programId: 4 });
  assert.equal(p.programId, 4);
  assert.equal(p.sheet, null);
  assert.equal(p.dir, "jump");
  assert.equal(p.i, at("program"));
});

test("the years' bound: 70 when the CMS leaves it unset, never above 99, so enrolment's 1200 months holds", () => {
  assert.equal(maxYearsOf(undefined), 70);
  assert.equal(maxYearsOf(0), 70);
  assert.equal(maxYearsOf(40), 40);
  assert.equal(maxYearsOf(100), 99);
  const wide = { ...ctx, maxYears: maxYearsOf(100) };
  const s = [
    { type: "together", field: "months", value: 11 },
    { type: "together", field: "years", value: 100 },
  ].reduce((x, e) => flowReducer(wide, x, e), flow());
  assert.ok(s.years * 12 + s.months <= 1200, `${s.years}y ${s.months}m`);
});

// The lab draws Welcome's sign-in link as the accent `.link`, and the free text's Skip in the quiet `.r1links`
// (screen review program/onboarding M9).
test("footLinkTone: Welcome's sign-in link is the accent link, Skip the quiet one", () => {
  assert.equal(footLinkTone("signIn"), "accent");
  assert.equal(footLinkTone("skip"), "quiet");
});
