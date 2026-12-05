// The v1 revision's rules as pure functions: the daily loop (docs/superpowers/specs/2026-12-01-v1-revision-data-model.md §4),
// onboarding's count, scoring, ranking and analysis rules (design §7), every notification and when it goes out
// (design §10), the paywall's routing (design §11) and what follows action 20 (design §12), written once so the lab plays the real rules and not a drawing of them. No DOM and no clock in here: every
// function takes what it needs. `v1-revision-loop.check.mjs` runs it under Node; the lab loads it as a script.
// Times are epoch milliseconds read as the device's local wall clock (the lab keeps them in UTC, so a key is a
// plain date). When the app builds this for real, each function below becomes one module with its own check.

(function (root) {
const DAY = 86400000, MIN = 60000;
const pad = (n) => String(n).padStart(2, "0");
const minutesOf = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
const keyOf = (ms) => { const d = new Date(ms); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
const msOfKey = (key) => Date.parse(`${key}T00:00:00Z`);
const addDays = (key, n) => keyOf(msOfKey(key) + n * DAY);
const mondayOf = (key) => addDays(key, -((new Date(msOfKey(key)).getUTCDay() + 6) % 7));
/** "09:00" → "9:00", the way the specs write a time. */
const clock = (hhmm) => { const [h, m] = hhmm.split(":"); return `${Number(h)}:${m}`; };
const clockOf = (ms) => { const d = new Date(ms); return `${d.getUTCHours()}:${pad(d.getUTCMinutes())}`; };

// ── §4.1 Day key ─────────────────────────────────────────────────────────
/** The day `now` belongs to. A day runs from one morning time to the next, and two floors keep it from moving back
 *  under the user. The first day is never short: the key is never earlier than the day the run started. And a new
 *  morning time starts tomorrow: the key is never earlier than the day the time was changed, so moving 9:00 to 16:00
 *  at three in the afternoon cannot turn today back into yesterday and deal a second card. */
function dayKey(now, s, enrolledOn) {
  return [keyOf(now - minutesOf(s.morning) * MIN), s.morningChangedOn, enrolledOn].filter(Boolean).sort().at(-1);
}
/** When the current day ends and the next card opens: the morning time on the next date, always the time now set. */
const nextMorning = (now, s, enrolledOn) => msOfKey(addDays(dayKey(now, s, enrolledOn), 1)) + minutesOf(s.morning) * MIN;

// ── §4.5 Profile key ─────────────────────────────────────────────────────
function profileKey(living, state, hasSequence) {
  const base = { cohabitants: "canonical", ldr: "ldr", separated: "separated" }[living];
  if (state !== "drifting") return base;
  const drifting = base === "canonical" ? "drifting" : `${base}-drifting`;
  return hasSequence(drifting) ? drifting : base; // program 8 has no drifting profiles
}

// ── §4.7 Access ──────────────────────────────────────────────────────────
/** entitlements: { loading?, premium?, programs?: number[] } */
function resolveAccess({ slot, programId, entitlements: e }) {
  if (slot <= 5) return "open";
  if (e.loading) return "pending"; // never guess open: it would flash a paid action at a free user
  return e.premium || (e.programs ?? []).includes(programId) ? "open" : "locked";
}
/** Starting a program is its own rule: the first run is free to start, any later one needs the subscription or
 *  that program's own entitlement. Once a run exists its first five slots are open by the rule above. */
function canStart({ programId, priorRuns = 0, entitlements: e }) {
  if (!priorRuns) return "open";
  if (e.loading) return "pending";
  return e.premium || (e.programs ?? []).includes(programId) ? "open" : "locked";
}

// ── §4.2 Today ───────────────────────────────────────────────────────────
/** The day a slot became the open card: slot 1 at enrolment, a pulled card on the day it was pulled,
 *  any other card the morning after the action before it. */
function openedOn(slot, run, days) {
  if (slot === 1) return run.enrolledOn;
  const prev = run.completions.find((c) => c.slot === slot - 1);
  if (!prev) return null;
  const sameDay = run.completions.filter((c) => c.dayKey === prev.dayKey);
  const pulled = !!days[prev.dayKey]?.oneMore && sameDay[0].slot === slot - 1;
  return pulled ? prev.dayKey : addDays(prev.dayKey, 1);
}
/**
 * What Today shows. run: { programId, enrolledOn, sequence: action[20], completions: [{slot, dayKey}] }.
 * days: { [dayKey]: { state: "waiting"|"active"|"closed", remindAt?, oneMore? } }. access: slot → open|locked|pending.
 */
function today({ run, days, key, access }) {
  if (!run) return { kind: "no-program" };
  const done = run.completions.length, next = done + 1;
  const todays = run.completions.filter((c) => c.dayKey === key);
  const last = run.completions[done - 1];
  const row = days[key] ?? { state: "waiting" };
  const card = (slot) => {
    const opened = openedOn(slot, run, days);
    return { kind: "card", slot, state: row.state ?? "waiting", remindAt: row.remindAt ?? null, carried: !!opened && opened < key, pulled: !!row.oneMore && todays.length === 1 };
  };
  if (done >= 20) return todays.length && last.dayKey === key ? { kind: "done", slot: 20, canOneMore: false, final: true } : { kind: "complete" };
  if (next >= 6 && access(next) === "pending") return { kind: "pending" };
  const locked = next >= 6 && access(next) === "locked";
  if (!todays.length) return locked ? { kind: "locked", slot: next, doneSlot: done } : card(next);
  if (todays.length === 1 && row.oneMore && !locked) return card(next);
  if (todays.length === 1)
    return { kind: "done", slot: last.slot, canOneMore: run.sequence[next - 1].i !== "vulnerable", opensPaywall: locked, nextSlot: next };
  return { kind: "done", slot: last.slot, canOneMore: false, nextSlot: next };
}

// ── §4.3 Position and counts ─────────────────────────────────────────────
/** The stage on Today is the stage of the card on screen, so a Done card keeps its own. `tiles` are that stage's five
 *  actions, numbered as in the program (stage 2 is 6 to 10): done, current (the open card) or later. A Done card
 *  leaves no tile current until the next card is dealt; a locked or finished user sees the finished stage, all done
 *  (feedback round 2, §1.2). */
function position({ view, run, key, target = 5, earlier = [] }) {
  const done = run.completions.length;
  const n = view.kind === "card" || view.kind === "done" ? view.slot : view.kind === "locked" ? view.doneSlot : Math.min(20, Math.max(1, done));
  const stage = Math.ceil(n / 5), first = (stage - 1) * 5 + 1;
  const open = view.kind === "card" ? view.slot : 0;
  const tiles = Array.from({ length: 5 }, (_, i) => ({ n: first + i, state: first + i <= done ? "done" : first + i === open ? "current" : "later" }));
  const monday = mondayOf(key);
  // This week counts across runs: an action done on Monday still counts after a new program starts on Thursday.
  return { n, stage, tiles, thisWeek: [...earlier, ...run.completions].filter((c) => c.dayKey >= monday).length, target, daysTaken: null };
}
/** "20 actions in {days} days": the only place days are counted. */
const daysTaken = (run) => { const last = run.completions.find((c) => c.slot === 20); return last ? (msOfKey(last.dayKey) - msOfKey(run.enrolledOn)) / DAY + 1 : null; };

// ── §4.4 Scores ──────────────────────────────────────────────────────────
/** It never goes down. completions carry the dimension of the action that was done. */
function scores({ baseline, completions, steps, completedPrimaries = [] }) {
  const out = {};
  for (const d of Object.keys(baseline))
    out[d] = Math.min(100, baseline[d] + steps.perAction * completions.filter((c) => c.dimension === d).length + steps.completionBonus * completedPrimaries.filter((p) => p === d).length);
  return out;
}

// ── §4.8 Celebration line ────────────────────────────────────────────────
/** First match wins: program end, stage end, first action, back after a gap, vulnerable, then the pools.
 *  recent: lines already shown, newest last. pick: (list) → one of them (the lab seeds it; the app uses random). */
function celebrationLine({ slot, carried, action, pools, recent = [], noRepeat = 5, pick = (l) => l[0] }) {
  const fill = (line) => line.replace("{5n}", String(slot)).replace("{n}", String(slot / 5));
  if (slot === 20) return { pool: "programEnd", line: pick(pools.programEnd) };
  if (slot % 5 === 0) return { pool: "stageEnd", line: fill(pick(pools.stageEnd)) };
  if (slot === 1) return { pool: "firstAction", line: pick(pools.firstAction) };
  if (carried) return { pool: "backAfterGap", line: pick(pools.backAfterGap) };
  const pool = action.i === "vulnerable" ? "vulnerable" : action.f;
  const lines = pool === "vulnerable" ? pools.vulnerable : [...pools[pool], ...pools.everyDay];
  const blocked = recent.slice(-noRepeat);
  const fresh = lines.filter((l) => !blocked.includes(l));
  // A pool shorter than the window (vulnerable has two lines) can run dry: then the one shown longest ago.
  const line = fresh.length ? pick(fresh) : [...lines].sort((a, b) => recent.lastIndexOf(a) - recent.lastIndexOf(b))[0];
  return { pool, line };
}

// ── Did it: the beat before the Feedback (feedback round 3, §3) ──────────
/** The first completion of a day gets the full beat; a second one the same day (One more today) the short form:
 *  a motion seen twice in a day is kept quick. `ms` is when the Feedback rises. */
const BEATS = { full: 1200, short: 600 };
const beatOf = ({ oneMore = false } = {}) => (oneMore ? "short" : "full");

// ── Swaps (design §8.4) ──────────────────────────────────────────────────
/** The slot's backup, or its alternate when an earlier swap already put the backup in the sequence. */
function swapTarget(entry, sequenceIds) {
  if (!sequenceIds.includes(entry.backup)) return entry.backup;
  return sequenceIds.includes(entry.alternate) ? null : entry.alternate;
}

// ── "Later today" (design §8.2) ──────────────────────────────────────────
/** A choice is hidden when its time has passed, or falls after the next morning, when the card has rolled over. */
function laterOptions({ now, settings, enrolledOn, sheet }) {
  const midnight = msOfKey(keyOf(now)), end = nextMorning(now, settings, enrolledOn);
  return [
    { id: "inTwoHours", at: now + 120 * MIN },
    { id: "thisEvening", at: midnight + minutesOf(sheet.thisEveningTime) * MIN },
    { id: "tonight", at: midnight + minutesOf(sheet.tonightTime) * MIN },
  ].filter((o) => o.at > now && o.at < end);
}

// ── Notifications (design §10) ───────────────────────────────────────────
/** The mornings set ahead each time the app is used (design §10.1), counted in days from that use. The Today spec's
 *  own proposal for a long absence, adopted in the final lab build: daily for the first five days nobody comes, then
 *  every other day, and on the fifteenth morning one last line ("Your program is still here."). After it, nothing. */
const MORNING_DAYS = [1, 2, 3, 4, 5, 7, 9, 11, 13], LAST_CALL_DAY = 15;
const MORNINGS = MORNING_DAYS.length;
/** The evening check is not sent within this many minutes of "I'm on it": said at 19:50 with the check at 20:00, it
 *  would ask "Did you get to it?" ten minutes later. */
const EVENING_FLOOR = 60;
/** The purchase sequence (FB 26): the mornings of these days after the day stage 1 was finished, then silence. */
const SEQUENCE = [["day1", 1], ["day3", 3], ["day7", 7], ["day30", 30]];
/** The price notice goes out this many days before launch pricing ends, or on the first free morning after that. */
const NOTICE_LEADS = [3, 2, 1];

/**
 * Everything scheduled on the device from `now` on, rebuilt whenever the app runs. Local only, so it can react to
 * nothing the device does not already know, and it has to hold for a user who never opens the app again.
 * sentToday: how many were already delivered on this day key. lock: null, or what `purchaseSequence` needs when
 * this user has finished stage 1 and has never bought anything.
 */
function notificationPlan({ now, key, view, row, settings, enrolledOn, allowed, sentToday = 0, mornings = MORNINGS, lock = null }) {
  if (!allowed) return [];
  const out = [];
  const active = view.kind === "card" && view.state === "active";
  if (active && row?.remindAt && row.remindAt > now) out.push({ type: "reminder", at: row.remindAt, key });
  const evening = msOfKey(keyOf(now)) + minutesOf(settings.evening) * MIN;
  const justSaid = row?.onItAt != null && evening - row.onItAt < EVENING_FLOOR * MIN; // row.onItAt: when "I'm on it" was said
  if (active && !row?.remindAt && !justSaid && evening > now && evening < nextMorning(now, settings, enrolledOn)) out.push({ type: "evening", at: evening, key });
  // At most two a day, counted from what was scheduled: a local notification cannot report that it fired.
  const plan = out.sort((a, b) => a.at - b.at).slice(0, Math.max(0, 2 - sentToday));
  // The morning one goes out on every day a card will be open: not while locked out, not once the run is complete.
  // The same card is still open on a day nobody came, so an absent user gets them further and further apart, then
  // the last line, then nothing. `mornings` cuts the list short (for a check); the last line goes with the whole list.
  const cardTomorrow = view.kind === "card" || (view.kind === "done" && !view.final && !view.opensPaywall);
  const first = nextMorning(now, settings, enrolledOn), on = (type, n) => ({ type, at: first + (n - 1) * DAY, key: addDays(key, n) });
  if (cardTomorrow) {
    for (const n of MORNING_DAYS.slice(0, mornings)) plan.push(on("morning", n));
    if (mornings >= MORNINGS) plan.push(on("stillHere", LAST_CALL_DAY));
  }
  // Locked out without ever having paid: the daily three have stopped, and the purchase sequence stands in.
  else if (lock) plan.push(...purchaseSequence({ now, settings, ...lock }));
  return plan;
}
/** The day the purchase sequence counts from: the day action 5 was done by someone who has never bought anything
 *  and is now locked out of action 6. Read from the completions, so it needs no stored date (design §10.3).
 *  Null for everyone else: a subscriber, a one-shot holder, and a subscriber who has lapsed ("stops for good"). */
function sequenceAnchor({ view, completions, everPurchased }) {
  const lockedOut = view.kind === "locked" || (view.kind === "done" && !!view.opensPaywall);
  if (!lockedOut || everPurchased) return null;
  return completions.find((c) => c.slot === 5)?.dayKey ?? null;
}
/**
 * FB 26. One a day at most, at the morning time, never in the evening. The four reminders go to everyone who
 * allowed notifications; the price notice only to someone who ticked offers, only while launch pricing is the
 * active price, and only if its end date is known. sent: the types already delivered, each of which goes out once.
 * The notice wants the morning three days before the end; when a reminder already has that morning, or it has
 * passed, it takes the next free one that is still before the end.
 */
function purchaseSequence({ now, anchorKey, settings, offers = false, launch = false, launchEnds = null, sent = [] }) {
  const morningOf = (key) => msOfKey(key) + minutesOf(settings.morning) * MIN;
  const steps = SEQUENCE.map(([type, n]) => ({ type, key: addDays(anchorKey, n) }));
  const out = steps.filter((n) => !sent.includes(n.type)).map((n) => ({ ...n, at: morningOf(n.key) })).filter((n) => n.at > now);
  if (offers && launch && launchEnds && !sent.includes("launchEnding")) {
    const taken = steps.map((n) => n.key);
    const key = NOTICE_LEADS.map((lead) => addDays(launchEnds, -lead)).find((k) => k > anchorKey && !taken.includes(k) && morningOf(k) > now);
    if (key) out.push({ type: "launchEnding", key, at: morningOf(key), date: launchEnds });
  }
  return out.sort((a, b) => a.at - b.at);
}
/** What a tap on a notification opens (Today spec, Notifications v2; FB 26's table). The evening one also carries
 *  two actions: Did it opens the Feedback, Not today closes the day without opening the app. */
const NOTIFICATION_OPENS = { morning: "today", reminder: "today", evening: "today", stillHere: "today", day1: "paywall", day3: "return", day7: "return", day30: "return", launchEnding: "paywall" };
const notificationOpens = (type) => NOTIFICATION_OPENS[type] ?? "today";
/** Whether a pulled card may offer "Later today": only while fewer than two are set for the day. */
const canRemindLater = ({ sentToday, scheduledToday }) => sentToday + scheduledToday < 2;

// ── Onboarding (design §7) ───────────────────────────────────────────────
/** The flow as one flat list, a step per screen: Welcome, Setup, Intro, the question cards, the free text, Results,
 *  the program, the account. Everything that counts or routes reads this list, so none of it can disagree with it. */
function onboardingSteps(questions) {
  return [{ kind: "welcome" }, { kind: "setup" }, { kind: "intro" }, ...questions.map((q, i) => ({ kind: "question", index: i, key: q.key })),
    { kind: "text" }, { kind: "results" }, { kind: "program" }, { kind: "account" }];
}
/** "N left": the screens still to come, up to and including the free text. 15 on Setup, 1 on the last question,
 *  and 0 (the count is hidden) on the free text, after it, and on Welcome. */
function leftCount(steps, index) {
  const first = steps.findIndex((s) => s.kind === "setup"), last = steps.findIndex((s) => s.kind === "text");
  return index < first || index >= last ? 0 : last - index;
}

/** One tap on a question (feedback round 3, §1): a pick goes on to the next step by itself after QUIZ_ADVANCE
 *  ms, as the 26 November build did. Only on the thirteen single-pick cards, and never with a screen reader or
 *  Switch Control on, where nothing moves by itself and Continue is the way on. */
const QUIZ_ADVANCE = 350;
const quizAdvances = ({ step, screenReader = false }) => !!step && step.kind === "question" && !screenReader;

/** Time together is stored as months. Years run 0 to maxYears and months 0 to 11: a stepper cannot leave its bounds. */
function stepTogether({ years, months }, field, delta, maxYears = 70) {
  const clamp = (n, hi) => Math.min(hi, Math.max(0, n));
  return field === "years" ? { years: clamp(years + delta, maxYears), months } : { years, months: clamp(months + delta, 11) };
}
const togetherMonths = ({ years, months }) => years * 12 + months;
/** Continue is live once all three are set. Time together counts as set once it is above zero. */
const setupComplete = ({ living, state, years = 0, months = 0 }) => !!living && !!state && togetherMonths({ years, months }) > 0;

// Scoring: good-partner/src/utils/scoring/calculate-scores.ts as it is, not a new formula. Questions carry the
// app's field names (key, dimension, isBlindSpot, isOpenText, options[{ value, score, mapsToDimension }]).
/** One dimension's score: the rounded average of its scored answers, then the blind-spot penalty (15, floor 10). */
function scoreDimension({ questions, answers, dimension, blindspotDimension }) {
  const scores = [];
  for (const question of questions.filter((q) => q.dimension === dimension && !q.isBlindSpot && !q.isOpenText)) {
    if (!question.options) continue;
    const answerValue = answers[question.key];
    if (answerValue == null) continue;
    const matched = question.options.find((opt) => opt.value === answerValue);
    if (!matched || matched.score == null) continue;
    scores.push(matched.score);
  }
  if (scores.length === 0) return null;
  const rounded = Math.round(scores.reduce((sum, x) => sum + x, 0) / scores.length);
  return dimension === blindspotDimension ? Math.max(10, rounded - 15) : rounded;
}
function quizScores({ questions, answers }) {
  const blind = questions.find((q) => q.isBlindSpot === true);
  const picked = blind && answers[blind.key] != null && blind.options ? blind.options.find((opt) => opt.value === answers[blind.key]) : null;
  const blindspotDimension = picked?.mapsToDimension || null;
  const dimensionScores = {};
  const dimensions = new Set();
  for (const q of questions) if (!q.isBlindSpot && !q.isOpenText && q.dimension) dimensions.add(q.dimension);
  for (const dimension of dimensions) {
    const score = scoreDimension({ questions, answers, dimension, blindspotDimension });
    if (score != null) dimensionScores[dimension] = score;
  }
  return { dimensionScores, blindspotDimension };
}

// ── §4.6 Program ranking ─────────────────────────────────────────────────
/** programs: [{ id, primary, supporting, eligibility, minCompleted }]. Lowest score on the primary dimension first,
 *  ties by the supporting dimension, then by program number. A strained user's candidates are only 2 and 7.
 *  prefer: the finished program's `nextPrograms`, in the owner's order. After a program it breaks a tie before the
 *  supporting dimension does; it never lifts a program over one with a lower score. */
function rankPrograms({ programs, state, scores, completedIds = [], prefer = [] }) {
  const order = (p) => (prefer.includes(p.id) ? prefer.indexOf(p.id) : prefer.length);
  return programs
    .filter((p) => p.eligibility.includes(state) && (p.minCompleted ?? 0) <= completedIds.length && !completedIds.includes(p.id))
    .sort((a, b) => scores[a.primary] - scores[b.primary] || order(a) - order(b) || scores[a.supporting] - scores[b.supporting] || a.id - b.id);
}
/** The one reason (FB 2). Strained: the program's own, since the state picked it. Otherwise the score line, which
 *  only ever names the program's primary dimension. "The most room to grow" is said only where it is true: on the
 *  recommended program and any other built on an equally low score. */
function programReason({ program, state, ranked, scores, copy, nameOf }) {
  if (state === "strained" && program.reason) return program.reason;
  const lowest = scores[program.primary] === scores[ranked[0].primary];
  return (lowest ? copy.scoreReason : copy.otherReason).replace("{dimension}", nameOf(program.primary));
}
/** Results' one Start here marker: always the recommended program's primary dimension (FB 3). */
const startHere = (ranked) => (ranked.length ? ranked[0].primary : null);
/** The strength the analysis names first: the highest score that is not the dimension the program works on. */
function strongest(scores, order, except = null) {
  return order.filter((d) => d !== except && d in scores).sort((a, b) => scores[b] - scores[a] || order.indexOf(a) - order.indexOf(b))[0] ?? null;
}

// ── The results analysis (data-model §3.9) ───────────────────────────────
/** What is accepted from the model: two or three sentences, under 60 words, no em dash, no digit, and nothing about
 *  the program: none of the program names, and not the word itself. Results is about the person and their answers;
 *  the program and its reason are the next screen's (feedback round 2, §2). Anything else is replaced by the
 *  fallback, so the rules hold whatever the model writes. */
function analysisAccepts(text, programNames = []) {
  const t = String(text ?? "").trim(), low = t.toLowerCase();
  const words = t.split(/\s+/).filter(Boolean).length, sentences = (t.match(/[.!?]+(?=\s|$)/g) ?? []).length;
  const namesIt = /\bprogram/.test(low) || programNames.some((n) => n && low.includes(String(n).toLowerCase()));
  return !!t && words < 60 && sentences >= 2 && sentences <= 3 && !/[—\d]/.test(t) && !namesIt;
}
/** The fixed text when generation fails or is slow. It never names the program either. A strained user's opens by
 *  saying things are hard (FB 3), and claims nothing about a score. */
function analysisFallback({ state, copy, top, dimension }) {
  const tpl = state === "strained" ? copy.analysisFallbackInDifficulty : copy.analysisFallback;
  const vars = { top, dimension };
  return tpl.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
}
/** Enough of an address to send a link to. The server is the real check. */
const emailOk = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s ?? "").trim());

// ── The paywall and the sealed letter (design §11) ───────────────────────
/** Which of the five variants a showing is. trigger: "soft" (after action 1's Done state has played), "gate" (Today
 *  would deal a locked action, or the locked card's button), "finished" (a completed program and no subscription) or
 *  "reminder" (a tap on the purchase reminder of day 3, 7 or 30, which FB 26 sends to Return whatever was seen).
 *  firstSeenOn is the day key the gate was first shown on; the soft offer never stamps it. */
function paywallVariant({ trigger, launch, firstSeenOn = null, key }) {
  if (trigger === "soft") return "soft";
  if (trigger === "finished") return "upgrade";
  if (trigger === "reminder") return "return";
  if (firstSeenOn && firstSeenOn !== key) return "return";
  return launch ? "launch" : "standard";
}
/** What a showing carries. The price is always the active one, on Return too. A block that waits on a decision
 *  renders only when its content exists (design §11.3). offering: the packages the store has, { monthly, upgrade }. */
function paywallBlocks({ variant, launch, offering = {}, quotes = [], holdsOneShot = false }) {
  const credit = variant === "upgrade" && holdsOneShot && !!offering.upgrade;
  return {
    pricing: credit ? "upgrade" : launch ? "launch" : "standard",
    mathsBox: credit,
    baseline: variant === "return",
    dismiss: variant === "soft",
    quotes: quotes.length > 0,
    otherOptions: !!offering.monthly && variant !== "upgrade",
  };
}
/** The soft offer: once, after action 1, to a user who has bought nothing. Never while the store is unknown. */
const softOfferDue = ({ slot, shown, entitlements: e }) => slot === 1 && !shown && !e.loading && !e.premium && !(e.programs ?? []).length;
/** How long the soft offer waits on action 1's Done card before it rises, counted from the last touch (feedback
 *  round 3, §5). It rises only while the user is still, and it counts as shown when it rises, not when it is due.
 *  The owner has tuned it twice (8 s in round 3, then "halfway", 4 s, in round 4), so the number is content:
 *  `paywallPage.variants.soft.waitSeconds`. This is the fallback when the CMS holds no usable number. */
const SOFT_OFFER_WAIT = 4000;
/** The wait in milliseconds from the CMS's seconds. Anything that is not a positive number gives SOFT_OFFER_WAIT. */
const softOfferWait = (seconds) => (typeof seconds === "number" && Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds * 1000) : SOFT_OFFER_WAIT);
/** Whether the soft offer may still rise: action 1's Done card is what Today shows. One more today, the next
 *  morning or a purchase each close the window for good; leaving Today and coming back the same day does not. */
const softOfferWindow = ({ view }) => view.kind === "done" && view.slot === 1 && !view.final;
/** What follows any purchase: the sealed letter, once ever. Seal it and Skip both end the asking (design §11.5). */
const afterPurchase = ({ letterAsked }) => (letterAsked ? "today" : "letter");
/** Seal it is live once something is written, within the limit. */
const letterOk = (text, limit = 160) => { const t = String(text ?? "").trim(); return t.length > 0 && t.length <= limit; };

// ── The end of a program (design §12) ────────────────────────────────────
/** What follows action 20, one step at a time: the program moment, the sealed letter if one is waiting, then what
 *  comes next by entitlement. A subscriber chooses; someone who already holds a program they have not done starts
 *  it; everyone else meets the upgrade. Asked again from Today's finished state, it skips what has been seen. */
function programEndStep({ momentSeen, letter = {}, entitlements: e, completedIds = [] }) {
  if (!momentSeen) return { step: "moment" };
  if (letter.sealed && !letter.opened) return { step: "letter" };
  if (e.loading) return { step: "pending" };
  if (e.premium) return { step: "choose" };
  const held = (e.programs ?? []).find((id) => !completedIds.includes(id));
  return held == null ? { step: "upgrade" } : { step: "start", programId: held };
}
/** The next-program screen: the programs open to the state, ranked on today's scores (§4.6), and the ones the state
 *  allows that still wait on a count of finished programs, with how many are left to do. */
function nextPrograms({ programs, state, scores, completedIds = [], after = [] }) {
  const ranked = rankPrograms({ programs, state, scores, completedIds, prefer: after });
  const locked = programs.filter((p) => p.eligibility.includes(state) && !completedIds.includes(p.id) && (p.minCompleted ?? 0) > completedIds.length)
    .map((p) => ({ program: p, toGo: p.minCompleted - completedIds.length }));
  return { ranked, locked };
}
/** How many of a program's 20 actions the user has already done, in any earlier run. */
const repeats = (sequenceIds, doneIds) => sequenceIds.filter((id) => doneIds.includes(id)).length;

// ── The Me tab (design §13) ──────────────────────────────────────────────
/** What each score has gained since the quiz (FB 25). A dimension that has not moved is left out: nothing is
 *  shown at zero, and a score never goes down. */
const gains = (scores, baseline) => Object.fromEntries(Object.keys(scores).filter((d) => scores[d] > baseline[d]).map((d) => [d, scores[d] - baseline[d]]));
/** Whole calendar months from one day key to a later one. */
const monthsBetween = (fromKey, toKey) => { const [y1, m1, d1] = fromKey.split("-").map(Number), [y2, m2, d2] = toKey.split("-").map(Number); return Math.max(0, (y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0)); };
/** Time together for the identity line: whole years, or months under a year. `months` is what the setup screen
 *  stored, and it is always months (read as years it was the build's "120 years"); it grows with the calendar from
 *  the day it was given. Null when it was never given. */
function together({ months, sinceKey, nowKey }) {
  if (!Number.isFinite(months) || months < 1) return null;
  const total = months + (sinceKey && nowKey ? monthsBetween(sinceKey, nowKey) : 0);
  return total < 12 ? { n: total, unit: total === 1 ? "month" : "months" } : { n: Math.floor(total / 12), unit: total < 24 ? "year" : "years" };
}
/** Where to grow: the lowest score. A tie goes to the config order, as Strongest does. */
const lowest = (scores, order) => order.filter((d) => d in scores).sort((a, b) => scores[a] - scores[b] || order.indexOf(a) - order.indexOf(b))[0] ?? null;
/** The blind spot the user named in the quiz, against today's scores: it either is the lowest score or it is not.
 *  A tie with the lowest counts as a match, so it never reads as a mismatch. Null when none was named. */
function blindSpotFact(picked, scores, order) {
  if (!picked || !(picked in scores)) return null;
  const low = lowest(scores, order);
  return scores[picked] === scores[low] ? { kind: "match", picked, lowest: picked } : { kind: "differ", picked, lowest: low };
}
/** The line of the band a score falls in (Config, Dimensions), or null where the bands leave a gap. */
const bandOf = (bands, score) => (bands ?? []).find((b) => score >= b.min && score <= b.max) ?? null;
/** A setting's clock time stepped by `delta` minutes, round the clock. It steps over `avoid`: the evening check
 *  cannot sit on the minute the day starts. */
function stepClock(hhmm, delta, avoid = null) {
  const step = (t) => { const m = (((minutesOf(t) + delta) % 1440) + 1440) % 1440; return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; };
  const next = step(hhmm);
  return next === avoid ? step(next) : next;
}
// ── Typing a number into a stepper (feedback round 2, §6) ────────────────
/** Digits typed in place of a stepper's number: two at most. Left empty, the field keeps what it held; otherwise the
 *  value is held to 0..max. */
function typedNumber(typed, held, max) {
  const digits = String(typed ?? "").replace(/\D/g, "").slice(0, 2);
  return digits ? Math.min(max, Number(digits)) : held;
}
/** Time together, typed: years 0 to maxYears, months 0 to 11. Months do not roll over into years. */
function typeTogether({ years, months }, field, typed, maxYears = 70) {
  return field === "years" ? { years: typedNumber(typed, years, maxYears), months } : { years, months: typedNumber(typed, months, 11) };
}
/** A time typed on the number pad, on the 24-hour clock the app writes everywhere: one or two digits are an hour
 *  ("7" is 07:00), three or four an hour and minutes ("730" is 07:30, "1830" is 18:30). Null for a time that does
 *  not exist. There is no AM and PM: "7" on the evening sheet is seven in the morning. */
function parseClock(typed) {
  const d = String(typed ?? "").replace(/\D/g, "");
  if (!d || d.length > 4) return null;
  const h = Number(d.length <= 2 ? d : d.slice(0, -2)), m = d.length <= 2 ? 0 : Number(d.slice(-2));
  return h > 23 || m > 59 ? null : `${pad(h)}:${pad(m)}`;
}
/** A setting's time, typed. A time that does not exist puts the old one back, and so does `avoid`: the evening check
 *  cannot sit on the minute the day starts, typed or stepped. */
function typedClock(typed, held, avoid = null) {
  const t = parseClock(typed);
  return !t || t === avoid ? held : t;
}
/** Later today's own time, typed: the next time the clock reads it. It is kept only if that is no later than `end`
 *  (the sheet's own limit: a reminder cannot pass the next morning time); otherwise the old time stays. */
function typedLater({ typed, held, now, end }) {
  const t = parseClock(typed);
  if (!t) return held;
  let at = msOfKey(keyOf(now)) + minutesOf(t) * MIN;
  if (at <= now) at += DAY;
  return at > end ? held : at;
}
/** Sign in with Apple can hide the address behind a relay nobody recognises. The Me tab then says how the user
 *  signed in, in place of an address that means nothing to them. */
const hiddenEmail = (account) => !!account && account.via === "apple" && /@privaterelay\.appleid\.com$/i.test(String(account.email ?? ""));
/** The "Confirm your email" row: only an account made with an email whose link has not been opened. */
const needsConfirm = (account) => !!account && account.via === "email" && !account.confirmed;

const LOOP = {
  DAY, MIN, minutesOf, keyOf, msOfKey, addDays, mondayOf, clock, clockOf,
  dayKey, nextMorning, profileKey, resolveAccess, openedOn, today, position, daysTaken, scores,
  celebrationLine, swapTarget, laterOptions, notificationPlan, canRemindLater,
  MORNINGS, MORNING_DAYS, LAST_CALL_DAY, EVENING_FLOOR, SEQUENCE, sequenceAnchor, purchaseSequence, notificationOpens,
  paywallVariant, paywallBlocks, softOfferDue, SOFT_OFFER_WAIT, softOfferWait, softOfferWindow, afterPurchase, letterOk,
  BEATS, beatOf, QUIZ_ADVANCE, quizAdvances,
  canStart, programEndStep, nextPrograms, repeats,
  gains, monthsBetween, together, lowest, blindSpotFact, bandOf, stepClock, needsConfirm, hiddenEmail,
  typedNumber, typeTogether, parseClock, typedClock, typedLater,
  onboardingSteps, leftCount, stepTogether, togetherMonths, setupComplete, scoreDimension, quizScores,
  rankPrograms, programReason, startHere, strongest, analysisAccepts, analysisFallback, emailOk,
};
if (typeof module !== "undefined" && module.exports) module.exports = LOOP;
else root.LOOP = LOOP;
})(typeof globalThis !== "undefined" ? globalThis : this);
