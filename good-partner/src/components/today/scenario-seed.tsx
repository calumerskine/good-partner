import { createContext, use, type ReactNode } from "react";
import type { SwapReason } from "@/types/domain";

/**
 * Dev only: what a gallery scenario fixes about Today that no fixture holds (07 §7): the sheet up and its page, the
 * notice, the card flipped, the swap reason picked, the Feedback's note open, and the beat held part-way. The flow
 * reads it once, as its starting state; outside a scenario there is none.
 */
export type SeedNotice =
  | "notificationsOff"
  | "firstNotToday"
  | "swap.leftOne"
  | "swap.leftNone"
  | "saveFailed";

export type TodaySeed = {
  sheet?: "when" | "later" | "custom" | "swap" | "feedback" | "note";
  /** The notice up, by its line. */
  notice?: SeedNotice;
  flipped?: boolean;
  reason?: SwapReason;
  /** The Feedback with its note field open, holding this text. */
  note?: string;
  /** The beat of Did it on the Done card, held at `at` ms on its clock. */
  beat?: { form: "full" | "short" | "reduced"; at: number };
};

const SeedCtx = createContext<TodaySeed | null>(null);

export function TodaySeedProvider({
  seed,
  children,
}: {
  seed: TodaySeed;
  children: ReactNode;
}) {
  return <SeedCtx value={seed}>{children}</SeedCtx>;
}

export function useTodaySeed(): TodaySeed | null {
  return use(SeedCtx);
}
