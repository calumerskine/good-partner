import Storage from "expo-sqlite/kv-store";
import {
  EMPTY_SIDE_DECK,
  parseSideDeck,
  sideDeckKey,
  type SideDeckState,
} from "@/utils/program/side-deck";

/**
 * The side deck's day on the device (spec §6.5), at `extra:<userId>:<day>`:
 * how many cards were drawn, the card in hand, and whether it was done. Draws,
 * put-backs and "Not today" live only here; the server hears of an extra only
 * on "Did it" (`user_extra_completions`).
 *
 * Synchronous, as `lastDealt` is: Today reads it in its render, so a re-open
 * shows the same card at rest on its first frame, never a new draw.
 */
export function readSideDeck(userId: string, day: string): SideDeckState {
  try {
    return parseSideDeck(Storage.getItemSync(sideDeckKey(userId, day)));
  } catch {
    // An unreadable store starts the day's deck over: the order is the same.
    return EMPTY_SIDE_DECK;
  }
}

export function writeSideDeck(userId: string, day: string, state: SideDeckState): void {
  try {
    Storage.setItemSync(sideDeckKey(userId, day), JSON.stringify(state));
  } catch {
    // Not worth failing a draw over: the worst case is a re-open from the top.
  }
}
