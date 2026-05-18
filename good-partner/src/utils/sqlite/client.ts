import type { SQLiteDatabase } from 'expo-sqlite'

export const DB_NAME = 'good-partner.db'

export async function migrateDbIfNeeded(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS user_onboarding_state (
      id TEXT PRIMARY KEY,
      current_step TEXT NOT NULL,
      answers TEXT,
      completed_at TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `)
}
