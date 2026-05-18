import type { SQLiteDatabase } from 'expo-sqlite'

export type OnboardingStateRow = {
  id: string
  currentStep: string
  answers: Record<string, any>
}

function generateId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

type RawRow = { id: string; current_step: string; answers: string | null }

export async function getOnboardingState(db: SQLiteDatabase): Promise<OnboardingStateRow | null> {
  const row = await db.getFirstAsync<RawRow>(
    'SELECT id, current_step, answers FROM user_onboarding_state LIMIT 1'
  )
  if (!row) return null
  let answers: Record<string, any> = {}
  try {
    answers = row.answers ? JSON.parse(row.answers) : {}
  } catch {
    // malformed JSON — start fresh
  }
  return { id: row.id, currentStep: row.current_step, answers }
}

export async function upsertOnboardingState(
  db: SQLiteDatabase,
  id: string,
  currentStep: string,
  answers: Record<string, any>
): Promise<void> {
  await db.runAsync(
    'INSERT OR REPLACE INTO user_onboarding_state (id, current_step, answers) VALUES (?, ?, ?)',
    [id, currentStep, JSON.stringify(answers)]
  )
}

export async function clearOnboardingState(db: SQLiteDatabase): Promise<void> {
  await db.runAsync('DELETE FROM user_onboarding_state')
}

export { generateId }
