import { getDatabase } from './database';
import { ensureQuizSeed } from './repositories/quizQuestions';
import { ensureSeedData } from './seed';

export { DATABASE_NAME, closeDatabase, getDatabase } from './database';
export { DATABASE_VERSION } from './migrations';
export * from './repositories/categories';
export * from './repositories/quizQuestions';
export * from './repositories/sessions';
export * from './repositories/settings';

let initialization: Promise<void> | null = null;

/** Opens (and migrates) the database and guarantees that seed data exists. */
export function initializeStorage(): Promise<void> {
  if (!initialization) {
    initialization = (async () => {
      await getDatabase();
      await ensureSeedData();
      await ensureQuizSeed();
    })().catch((error) => {
      initialization = null;
      throw error;
    });
  }
  return initialization;
}
