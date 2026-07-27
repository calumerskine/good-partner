import type { SQLiteDatabase } from "expo-sqlite";

export type OnboardingStateRow = {
  id: string;
  currentStep: string;
  answers: Record<string, unknown>;
  completedAt: string | null;
};

function generateId(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

type RawRow = { id: string; current_step: string; answers: string | null; completed_at: string | null };

export async function getOnboardingState(
  db: SQLiteDatabase,
): Promise<OnboardingStateRow | null> {
  const row = await db.getFirstAsync<RawRow>(
    "SELECT id, current_step, answers, completed_at FROM user_onboarding_state LIMIT 1",
  );
  if (!row) return null;
  let answers: Record<string, unknown> = {};
  try {
    answers = row.answers ? JSON.parse(row.answers) : {};
  } catch {
    // malformed JSON — start fresh
  }
  return { id: row.id, currentStep: row.current_step, answers, completedAt: row.completed_at };
}

export async function upsertOnboardingState(
  db: SQLiteDatabase,
  id: string,
  currentStep: string,
  answers: Record<string, unknown>,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO user_onboarding_state (id, current_step, answers)
     VALUES (?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       current_step = excluded.current_step,
       answers = excluded.answers`,
    [id, currentStep, JSON.stringify(answers)],
  );
}

export async function clearOnboardingState(db: SQLiteDatabase): Promise<void> {
  await db.runAsync("DELETE FROM user_onboarding_state");
}

export async function markOnboardingComplete(db: SQLiteDatabase): Promise<void> {
  await db.runAsync(
    `UPDATE user_onboarding_state SET completed_at = datetime('now')`,
  );
}

export { generateId };

type RawResultsRow = {
  id: string;
  dimension_scores: string;
  blindspot_dimension: string | null;
  open_text: string | null;
  selected_program_id: number | null;
};

export async function saveOnboardingResults(
  db: SQLiteDatabase,
  results: {
    dimensionScores: Record<string, number>;
    blindspotDimension: string | null;
    openText: string | null;
    selectedProgramId: number | null;
  },
): Promise<void> {
  await db.runAsync(
    `INSERT OR REPLACE INTO onboarding_results (id, dimension_scores, blindspot_dimension, open_text, selected_program_id)
     VALUES (?, ?, ?, ?, ?)`,
    [
      'onboarding_results',
      JSON.stringify(results.dimensionScores),
      results.blindspotDimension,
      results.openText,
      results.selectedProgramId,
    ],
  );
}

export async function getOnboardingResults(
  db: SQLiteDatabase,
): Promise<{
  dimensionScores: Record<string, number>;
  blindspotDimension: string | null;
  openText: string | null;
  selectedProgramId: number | null;
} | null> {
  const row = await db.getFirstAsync<RawResultsRow>(
    "SELECT id, dimension_scores, blindspot_dimension, open_text, selected_program_id FROM onboarding_results WHERE id = 'onboarding_results'",
  );
  if (!row) return null;
  let dimensionScores: Record<string, number> = {};
  try {
    dimensionScores = row.dimension_scores ? JSON.parse(row.dimension_scores) : {};
  } catch {
    // malformed JSON — return empty scores
  }
  return {
    dimensionScores,
    blindspotDimension: row.blindspot_dimension,
    openText: row.open_text,
    selectedProgramId: row.selected_program_id,
  };
}
