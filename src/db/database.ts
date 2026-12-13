import * as SQLite from 'expo-sqlite';

import { migrateDatabase } from './migrations';

export const DATABASE_NAME = 'pomodoro.db';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function openAndPrepare(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  await migrateDatabase(db);
  return db;
}

/**
 * Single shared connection. Safe to call from React components, repositories
 * and background tasks — the database is opened and migrated exactly once.
 */
export function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = openAndPrepare().catch((error) => {
      // Allow a retry on the next call instead of caching a rejected promise.
      databasePromise = null;
      throw error;
    });
  }
  return databasePromise;
}

/** Closes the connection, mostly useful for tests and data re-import. */
export async function closeDatabase(): Promise<void> {
  if (!databasePromise) {
    return;
  }
  const db = await databasePromise.catch(() => null);
  databasePromise = null;
  await db?.closeAsync();
}
