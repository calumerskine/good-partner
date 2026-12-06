// What the done-action sheet shows, and what its Save does (08 §5.3). Pure: imports `@/` only as types.
// Checked by done-action.check.mjs.
import type { Run } from "@/hooks/use-loop";
import type { Action } from "@/utils/sanity/types/action";
import type { Program } from "@/utils/sanity/types/program";
import type { CompletionRow } from "@/utils/supabase/api/completions";

export type DoneActionView = {
  completion: CompletionRow;
  action: Action;
  stage: 1 | 2 | 3 | 4;
  theme: string;
  total: number;
};

const PER_STAGE = 5;

/**
 * The sheet's content for a done slot of any run passed (the host passes `[run, ...history]`). The action is
 * the one actually done (`completion.actionId`, which a swap may have changed), the stage `ceil(slot / 5)`
 * with its theme from the run's program, `total` the run's sequence length. Any missing piece gives null.
 */
export function doneActionView(i: {
  target: { runId: string; slot: number } | null;
  runs: Run[];
  actions: Record<string, Action> | undefined;
  programs: Program[] | undefined;
}): DoneActionView | null {
  if (!i.target || !i.actions || !i.programs) return null;
  const { runId, slot } = i.target;
  const run = i.runs.find((r) => r.id === runId);
  if (!run) return null;
  const completion = run.completions.find((c) => c.slot === slot);
  if (!completion) return null;
  const action = i.actions[completion.actionId];
  if (!action) return null;
  const program = i.programs.find((p) => p.programId === run.programId);
  if (!program) return null;
  const n = Math.ceil(slot / PER_STAGE);
  if (n < 1 || n > 4) return null;
  const stage = n as 1 | 2 | 3 | 4;
  const theme = program.stages[stage - 1]?.theme;
  if (theme === undefined) return null;
  return { completion, action, stage, theme, total: run.sequence.length };
}

/** At most `limit` characters, counted as the server counts them (code points). */
const cap = (s: string, limit: number) =>
  [...s].slice(0, limit).join("").trim();

/** What Save does: trims, caps at `limit`, blank becomes null; `save` false when nothing changed. */
export function noteChange(
  saved: string | null,
  typed: string,
  limit: number,
): { save: boolean; value: string | null } {
  const text = cap(typed.trim(), limit);
  const value = text.length === 0 ? null : text;
  const before =
    saved === null || saved.trim().length === 0 ? null : saved.trim();
  return { save: value !== before, value };
}
