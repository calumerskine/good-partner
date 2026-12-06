/** Why a loop action refused before writing (06 §6). A database error is thrown as it came, after a refresh. */
export type LoopErrorReason =
  | "not-ready"
  | "no-card"
  | "no-more"
  | "no-swaps-left"
  | "already-swapped"
  | "no-swap-target"
  | "too-long"
  | "content";

export class LoopError extends Error {
  readonly reason: LoopErrorReason;
  constructor(reason: LoopErrorReason) {
    super(`loop: ${reason}`);
    this.name = "LoopError";
    this.reason = reason;
  }
}
