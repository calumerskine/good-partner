// The clock setting sheet's choices (11 §5.2): its title, the time it steps over, its button, and whether a save
// writes anything. Pure: imports `@/` only as types. Checked by clock-sheet.check.mjs.
import type { Clock } from "@/types/domain";

export type ClockSheetPlan = {
  title: "askTitle" | "eveningTitle";
  /** The other setting's time: the stepper steps over it and a typed time cannot land on it. */
  avoid: Clock;
  /** `named`: "Remind me at {time}". `save`: Save. */
  cta: "named" | "save";
  /** False for the time already saved: the sheet just closes, and an unchanged morning stamps nothing. */
  save: (held: Clock) => boolean;
};

export function clockSheetPlan(i: {
  which: "morning" | "evening";
  settings: { morning: Clock; evening: Clock };
  permission: "granted" | "denied" | "undetermined";
}): ClockSheetPlan {
  const morning = i.which === "morning";
  const saved = morning ? i.settings.morning : i.settings.evening;
  return {
    title: morning ? "askTitle" : "eveningTitle",
    avoid: morning ? i.settings.evening : i.settings.morning,
    cta: morning && i.permission === "granted" ? "named" : "save",
    save: (held) => held !== saved,
  };
}

/** The time the button names and a save writes: a time being typed (not yet committed by leaving the field) wins
 *  over the held one, unless it is the avoided time, which the field would put back. */
export function chosenClock(held: Clock, draft: Clock | null, avoid: Clock): Clock {
  return draft !== null && draft !== avoid ? draft : held;
}
