import { reloadAppAsync } from 'expo'
import { deleteDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite'

export const DB_NAME = 'good-partner.db'

/** Closes the open connection, deletes the DB file, and reloads the app. */
export async function nukeLocalDatabase(db: SQLiteDatabase): Promise<void> {
  await db.closeAsync()
  await deleteDatabaseAsync(DB_NAME)
  await reloadAppAsync('Local SQLite database reset')
}

export async function migrateDbIfNeeded(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS user_onboarding_state (
      id TEXT PRIMARY KEY,
      current_step TEXT NOT NULL,
      answers TEXT,
      completed_at TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS onboarding_results (
      id TEXT PRIMARY KEY,
      dimension_scores TEXT NOT NULL,
      blindspot_dimension TEXT,
      open_text TEXT,
      selected_program_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `)
}
