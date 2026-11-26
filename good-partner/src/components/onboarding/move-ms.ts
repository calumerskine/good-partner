import { dealContact } from "@/components/table/deal-pose";
import { Motion } from "@/constants/motion";

const TABLE = Motion.table;
const TURN = TABLE.turn;
const RISE = TABLE.rise;

/**
 * Each move's clip length, from the shapes in `Motion.table` (`table-flow`):
 * what `transitionMs` reads. Shared by the wizard and the check-in, which
 * deals from a deck of its own and never plays a tuck or a rise.
 */
export const MOVE_MS = {
  throwMs: TABLE.throw.ms,
  drawAt: TABLE.draw.at,
  drawTotal: dealContact(TABLE.draw.shape) + TABLE.draw.shape.settle,
  undrawMs: TABLE.draw.shape.wind + TABLE.draw.shape.flight,
  // The tuck is over when card 1 has settled behind card 2; the untuck when card 1 is flat.
  turnMs: Math.max(TURN.down + TURN.settle, TURN.inMs),
  unturnMs: Math.max(TURN.backOutMs, TURN.back.down + TURN.back.swap + TURN.back.up),
  riseMs: RISE.rise.at + RISE.rise.ms,
  liftMs: RISE.lift.ms,
  sinkMs: RISE.sink.ms,
  unliftMs: RISE.unlift.ms,
  panMs: Motion.camera.pan.ms,
  nightMs: Motion.duration.slow,
};
