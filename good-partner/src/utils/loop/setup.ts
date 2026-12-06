// Setup (design §7): time together, the steppers, typing into them, and when Continue is live.
import type { LivingSituation, RelationshipState } from "@/types/domain";
import type { Together } from "./types.ts";

/** Time together is stored as months. Years run 0 to maxYears and months 0 to 11: a stepper cannot leave its bounds. */
export function stepTogether({ years, months }: Together, field: "years" | "months", delta: number, maxYears = 70): Together {
  const clamp = (n: number, hi: number) => Math.min(hi, Math.max(0, n));
  return field === "years" ? { years: clamp(years + delta, maxYears), months } : { years, months: clamp(months + delta, 11) };
}

export function togetherMonths({ years, months }: Together): number {
  return years * 12 + months;
}

/** Continue is live once all three are set. Time together counts as set once it is above zero. */
export function setupComplete({ living, state, years = 0, months = 0 }: {
  living: LivingSituation | null;
  state: RelationshipState | null;
  years?: number;
  months?: number;
}): boolean {
  return !!living && !!state && togetherMonths({ years, months }) > 0;
}

// ── Typing a number into a stepper (feedback round 2, §6) ──
/** Digits typed in place of a stepper's number: two at most. Left empty, the field keeps what it held; otherwise the
 *  value is held to 0..max. */
export function typedNumber(typed: string, held: number, max: number): number {
  const digits = String(typed ?? "").replace(/\D/g, "").slice(0, 2);
  return digits ? Math.min(max, Number(digits)) : held;
}

/** Time together, typed: years 0 to maxYears, months 0 to 11. Months do not roll over into years. */
export function typeTogether({ years, months }: Together, field: "years" | "months", typed: string, maxYears = 70): Together {
  return field === "years" ? { years: typedNumber(typed, years, maxYears), months } : { years, months: typedNumber(typed, months, 11) };
}
