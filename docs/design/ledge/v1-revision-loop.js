// The v1 revision's daily loop as pure functions: docs/superpowers/specs/2026-12-01-v1-revision-data-model.md §4,
// written once so the lab plays the real rules and not a drawing of them. No DOM and no clock in here: every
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
/** Which morning time is in force: a new one starts tomorrow, so today is never dealt twice. */
function morningInForce(now, s) {
  if (s.morningPrev && s.morningChangedOn && keyOf(now - minutesOf(s.morningPrev) * MIN) === s.morningChangedOn) return s.morningPrev;
  return s.morning;
}
/** The day `now` belongs to. A day runs from one morning time to the next; the first day is never short. */
function dayKey(now, s, enrolledOn) {
  const key = keyOf(now - minutesOf(morningInForce(now, s)) * MIN);
  return enrolledOn && key < enrolledOn ? enrolledOn : key;
}
/** When the current day ends and the next card opens. */
function nextMorning(now, s, enrolledOn) {
  const key = dayKey(now, s, enrolledOn);
  let at = msOfKey(addDays(key, 1)) + minutesOf(morningInForce(now, s)) * MIN;
  // A morning time changed today takes over tomorrow and can move the boundary: walk to where the day really turns.
  while (dayKey(at, s, enrolledOn) === key) at += MIN;
  return at;
}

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
/** N of 20 is the card on screen, so a Done card keeps its own number. Five dots for that card's stage. */
function position({ view, run, key, target = 5 }) {
  const done = run.completions.length;
  const n = view.kind === "card" || view.kind === "done" ? view.slot : view.kind === "locked" ? view.doneSlot : Math.min(20, Math.max(1, done));
  const stage = Math.ceil(n / 5), first = (stage - 1) * 5 + 1;
  const open = view.kind === "card" ? view.slot : 0;
  const dots = Array.from({ length: 5 }, (_, i) => (first + i <= done ? "done" : first + i === open ? "current" : "empty"));
  const monday = mondayOf(key);
  return { n, stage, dots, thisWeek: run.completions.filter((c) => c.dayKey >= monday).length, target, daysTaken: null };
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

// ── Notifications (design §10.1) ─────────────────────────────────────────
/**
 * What is scheduled on the device from `now` on, rebuilt on every state change. Local only, so it can react to
 * nothing the device does not already know. sentToday: how many were already delivered on this day key.
 */
function notificationPlan({ now, key, view, row, settings, enrolledOn, allowed, sentToday = 0 }) {
  if (!allowed) return [];
  const out = [];
  const active = view.kind === "card" && view.state === "active";
  if (active && row?.remindAt && row.remindAt > now) out.push({ type: "reminder", at: row.remindAt, key });
  const evening = msOfKey(keyOf(now)) + minutesOf(settings.evening) * MIN;
  if (active && !row?.remindAt && evening > now && evening < nextMorning(now, settings, enrolledOn)) out.push({ type: "evening", at: evening, key });
  // At most two a day, counted from what was scheduled: a local notification cannot report that it fired.
  const today = out.sort((a, b) => a.at - b.at).slice(0, Math.max(0, 2 - sentToday));
  // The morning one goes out on every day a card will be open: not while locked out, not once the run is complete.
  const cardTomorrow = view.kind === "card" || (view.kind === "done" && !view.final && !view.opensPaywall);
  if (cardTomorrow) today.push({ type: "morning", at: nextMorning(now, settings, enrolledOn), key: addDays(key, 1) });
  return today;
}
/** Whether a pulled card may offer "Later today": only while fewer than two are set for the day. */
const canRemindLater = ({ sentToday, scheduledToday }) => sentToday + scheduledToday < 2;

const LOOP = {
  DAY, MIN, minutesOf, keyOf, msOfKey, addDays, mondayOf, clock, clockOf,
  dayKey, nextMorning, morningInForce, profileKey, resolveAccess, openedOn, today, position, daysTaken, scores,
  celebrationLine, swapTarget, laterOptions, notificationPlan, canRemindLater,
};
if (typeof module !== "undefined" && module.exports) module.exports = LOOP;
else root.LOOP = LOOP;
})(typeof globalThis !== "undefined" ? globalThis : this);
