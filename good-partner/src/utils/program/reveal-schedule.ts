import type { Tick } from "./ruler-ticks";

/** Which marks a celebration draws. One member per event tier — not a general
 *  animation system. */
export type Reveal =
  | { kind: "tick"; day: number }
  | { kind: "week"; week: number }
  | { kind: "all" };

export type RevealEntry = {
  /** 1-based day, matching `Tick.day`. */
  day: number;
  /** Milliseconds after the reveal starts. */
  delay: number;
  /**
   * `grow` — the tick rises from nothing into the state `rulerTicks` gave it.
   * `flare` — the tick is already drawn; it pulses in the accent and settles
   * back. A week's days are already ink by the time the week is celebrated, so
   * there is nothing left for them to grow into.
   */
  motion: "grow" | "flare";
};

/** Gap between consecutive ticks, per mode. `all` is faster because it has
 *  twenty of them to get through and still finish inside ~1.2s. */
export const RevealStagger = { week: 90, all: 55 } as const;

/**
 * Which ticks animate, when, and how.
 *
 * Deliberately pure and deliberately separate from the component: the
 * animation itself cannot be checked, but the schedule driving it can, and a
 * silently empty or misordered schedule is exactly how this would break.
 *
 * Ticks with no entry are not "hidden" — they render statically at their final
 * state. An empty schedule therefore degrades to today's behaviour rather than
 * to a blank ruler.
 */
export function revealSchedule(
  ticks: Tick[],
  reveal: Reveal,
  weekLength = 5,
): RevealEntry[] {
  if (ticks.length === 0) return [];

  if (reveal.kind === "all") {
    return ticks.map((t, i) => ({
      day: t.day,
      delay: i * RevealStagger.all,
      motion: "grow",
    }));
  }

  if (reveal.kind === "tick") {
    const hit = ticks.find((t) => t.day === reveal.day);
    return hit ? [{ day: hit.day, delay: 0, motion: "grow" }] : [];
  }

  // A week length of zero would make every day week 1 and the range infinite.
  if (weekLength < 1 || reveal.week < 1) return [];
  const first = (reveal.week - 1) * weekLength + 1;
  const last = reveal.week * weekLength;
  return ticks
    .filter((t) => t.day >= first && t.day <= last)
    .map((t, i) => ({
      day: t.day,
      delay: i * RevealStagger.week,
      motion: "flare",
    }));
}
