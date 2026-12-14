import type { SQLiteDatabase } from 'expo-sqlite';

/** Bump together with a new migration block below. */
export const DATABASE_VERSION = 4;

const MIGRATION_001 = `
CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  color_hex TEXT NOT NULL,
  work_duration_sec INTEGER NOT NULL,
  short_break_sec INTEGER NOT NULL,
  long_break_sec INTEGER,
  cycles_count INTEGER NOT NULL,
  background_image_path TEXT,
  overlay_opacity REAL NOT NULL DEFAULT 0.65,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY NOT NULL,
  category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  started_at INTEGER NOT NULL,
  ended_at INTEGER NOT NULL,
  actual_duration_sec INTEGER NOT NULL,
  planned_duration_sec INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('completed', 'partial')),
  phase TEXT NOT NULL DEFAULT 'focus' CHECK (phase IN ('focus', 'short_break', 'long_break')),
  date_key TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_date_key ON sessions (date_key);
CREATE INDEX IF NOT EXISTS idx_sessions_category_id ON sessions (category_id);
CREATE INDEX IF NOT EXISTS idx_sessions_started_at ON sessions (started_at DESC);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
`;

const MIGRATION_002 = `
CREATE TABLE IF NOT EXISTS goals (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
  category_name TEXT NOT NULL,
  category_color_hex TEXT NOT NULL,
  target_sec INTEGER NOT NULL,
  deadline_key TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  completed_at INTEGER,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed'))
);

CREATE INDEX IF NOT EXISTS idx_goals_status ON goals (status);
CREATE INDEX IF NOT EXISTS idx_goals_category_id ON goals (category_id);
`;

const MIGRATION_003 = `
ALTER TABLE categories ADD COLUMN background_luminance REAL;
`;

const MIGRATION_004 = `
CREATE TABLE IF NOT EXISTS quiz_questions (
  theme_id TEXT PRIMARY KEY NOT NULL,
  questions TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
`;

const MIGRATIONS: Record<number, string> = {
  1: MIGRATION_001,
  2: MIGRATION_002,
  3: MIGRATION_003,
  4: MIGRATION_004,
};

export async function migrateDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await db.execAsync('PRAGMA foreign_keys = ON;');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version;');
  let version = row?.user_version ?? 0;

  if (version > DATABASE_VERSION) {
    throw new Error(
      `База данных создана более новой версией приложения (v${version} > v${DATABASE_VERSION}). Обновите приложение.`
    );
  }

  while (version < DATABASE_VERSION) {
    const nextVersion = version + 1;
    const migration = MIGRATIONS[nextVersion];
    if (!migration) {
      throw new Error(`Не найдена миграция базы данных до версии ${nextVersion}`);
    }
    await db.withTransactionAsync(async () => {
      await db.execAsync(migration);
    });
    version = nextVersion;
  }

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION};`);
}
