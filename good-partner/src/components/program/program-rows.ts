// The program screen's four stage rows (08 §5.1). Pure: imports `@/` only as types. Checked by
// program-rows.check.mjs.
import type { Access, TileState, TodayView } from "@/utils/loop/types";

export type StageRowModel = {
  stage: 1 | 2 | 3 | 4;
  /** The stage's first slot: 1, 6, 11, 16. */
  first: number;
  tiles: { n: number; state: TileState }[];
  locked: boolean;
};

const STAGES = [1, 2, 3, 4] as const;
const PER_STAGE = 5;
/** The first slot a free user can be locked out of (stage 2). */
const FIRST_GATED = 6;

const firstOf = (stage: number) => (stage - 1) * PER_STAGE + 1;

/**
 * The live form's four rows. `done`: the slots completed in this run. A tile is done when its slot is in
 * `done`, else current when today's card is on it, else later. A row is locked when its first slot is gated
 * (6 or more), `access` says `locked`, and at least one of its tiles is not done: a fully done stage is
 * never shown as locked.
 */
export function programRows(i: {
  done: number[];
  view: TodayView;
  access: (slot: number) => Access;
}): { rows: StageRowModel[]; anyLocked: boolean } {
  const done = new Set(i.done);
  const current = i.view.kind === "card" ? i.view.slot : null;
  const rows = STAGES.map((stage): StageRowModel => {
    const first = firstOf(stage);
    const tiles = Array.from({ length: PER_STAGE }, (_, j) => {
      const n = first + j;
      const state: TileState = done.has(n)
        ? "done"
        : n === current
          ? "current"
          : "later";
      return { n, state };
    });
    const locked =
      first >= FIRST_GATED &&
      i.access(first) === "locked" &&
      tiles.some((t) => t.state !== "done");
    return { stage, first, tiles, locked };
  });
  return { rows, anyLocked: rows.some((r) => r.locked) };
}

/** The locked form's four rows: every tile later, stage 1 open, stages 2 to 4 locked. */
export function previewRows(): StageRowModel[] {
  return STAGES.map((stage) => {
    const first = firstOf(stage);
    return {
      stage,
      first,
      tiles: Array.from({ length: PER_STAGE }, (_, j) => ({
        n: first + j,
        state: "later" as const,
      })),
      locked: stage > 1,
    };
  });
}
