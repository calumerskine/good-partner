// §4.2 Today (data model M §4.2).
import type { DayKey } from "@/types/domain";
import type { Access, DayRow, LoopRun, TodayView } from "./types.ts";
import { addDays } from "./time.ts";

const EMPTY_ROW: DayRow = { state: "waiting", remindAt: null, onItAt: null, oneMore: false };

/** The day a slot became the open card: slot 1 at enrolment, a pulled card on the day it was pulled,
 *  any other card the morning after the action before it. */
export function openedOn(slot: number, run: LoopRun, days: Record<DayKey, DayRow>): DayKey | null {
  if (slot === 1) return run.enrolledOn;
  const prev = run.completions.find((c) => c.slot === slot - 1);
  if (!prev) return null;
  const sameDay = run.completions.filter((c) => c.dayKey === prev.dayKey);
  const pulled = !!days[prev.dayKey]?.oneMore && sameDay[0].slot === slot - 1;
  return pulled ? prev.dayKey : addDays(prev.dayKey, 1);
}

/**
 * What Today shows. run: the program, its enrolment day, the 20 actions and the completions so far.
 * days: the day rows by day key. access: slot → open | locked | pending.
 * Every Done carries all six fields: `opensPaywall` whenever the next slot resolves locked (on the one-done and
 * the two-done branch alike), `final` only on slot 20, `nextSlot` null only there.
 */
export function today({ run, days, key, access }: {
  run: LoopRun | null;
  days: Record<DayKey, DayRow>;
  key: DayKey;
  access: (slot: number) => Access;
}): TodayView {
  if (!run) return { kind: "no-program" };
  const done = run.completions.length, next = done + 1;
  const todays = run.completions.filter((c) => c.dayKey === key);
  const last = run.completions[done - 1];
  const row = days[key] ?? EMPTY_ROW;
  const card = (slot: number): TodayView => {
    const opened = openedOn(slot, run, days);
    return { kind: "card", slot, state: row.state ?? "waiting", remindAt: row.remindAt ?? null, carried: !!opened && opened < key, pulled: !!row.oneMore && todays.length === 1 };
  };
  if (done >= 20)
    return todays.length && last.dayKey === key
      ? { kind: "done", slot: 20, canOneMore: false, opensPaywall: false, nextSlot: null, final: true }
      : { kind: "complete" };
  if (next >= 6 && access(next) === "pending") return { kind: "pending" };
  const locked = next >= 6 && access(next) === "locked";
  if (!todays.length) return locked ? { kind: "locked", slot: next, doneSlot: done } : card(next);
  if (todays.length === 1 && row.oneMore && !locked) return card(next);
  if (todays.length === 1)
    return { kind: "done", slot: last.slot, canOneMore: run.sequence[next - 1].intensity !== "vulnerable", opensPaywall: locked, nextSlot: next, final: false };
  return { kind: "done", slot: last.slot, canOneMore: false, opensPaywall: locked, nextSlot: next, final: false };
}
