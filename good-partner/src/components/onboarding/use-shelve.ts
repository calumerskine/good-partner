import { useCarryOut } from "@/components/stage/carry";
import { PROGRAM_SLOT, useDeckRect } from "@/components/table/deck";
import { Motion } from "@/constants/motion";

/**
 * Shelving the chosen program (`toBridge`): its card, and the deck under it,
 * fly from this step into the deck at the table's top-right corner, turning
 * face down, and `then` moves the wizard on `shelve.panAt` later, so the
 * camera follows the card. The deck lands on the sealed note's envelope if
 * one is waiting there (`CornerEnvelope`). Used by the results' "Choose this
 * program" and by the overview's footer: both leave with the card.
 *
 * The caller guards against a second press: between the press and `then`, a
 * second shelve would commit (and skip a step) twice.
 */
export function useShelve(): (then: () => void) => void {
  const carryOut = useCarryOut();
  const deckRect = useDeckRect();
  return (then) => {
    const S = Motion.table.shelve;
    void carryOut({
      name: PROGRAM_SLOT,
      to: deckRect,
      ms: S.ms,
      lift: S.lift,
      turn: [0, S.turn],
      back: [0, 1],
      holdMs: S.panAt + Motion.camera.pan.ms - S.ms,
    });
    setTimeout(then, S.panAt);
  };
}
