import { getDatabase } from '@/db/database';
import { QUIZZES, parseQuizQuestions } from '@/lib/quizzes';
import type { QuizQuestion } from '@/lib/quizzes';
import { getAppSettings, updateAppSettings } from '@/db/repositories/settings';

type QuizRow = { theme_id: string; questions: string };

/**
 * Quiz questions live in the database so they can be changed by importing an
 * edited backup file, without rebuilding the app. The bundled defaults in
 * `src/lib/quizzes` remain the fallback: if a row is missing or corrupt, the
 * quiz still works.
 */
export async function getQuizQuestions(themeId: string): Promise<QuizQuestion[] | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<QuizRow>(
    'SELECT theme_id, questions FROM quiz_questions WHERE theme_id = ?',
    themeId
  );
  if (!row) {
    return null;
  }

  try {
    return parseQuizQuestions(JSON.parse(row.questions));
  } catch {
    return null;
  }
}

/** All stored overrides, keyed by theme id. Invalid rows are skipped. */
export async function getAllQuizQuestions(): Promise<Record<string, QuizQuestion[]>> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<QuizRow>('SELECT theme_id, questions FROM quiz_questions');

  const result: Record<string, QuizQuestion[]> = {};
  for (const row of rows) {
    try {
      const parsed = parseQuizQuestions(JSON.parse(row.questions));
      if (parsed) {
        result[row.theme_id] = parsed;
      }
    } catch {
      // Skip corrupt rows; the bundled defaults still apply.
    }
  }
  return result;
}

export async function saveQuizQuestions(
  themeId: string,
  questions: QuizQuestion[]
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO quiz_questions (theme_id, questions, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(theme_id) DO UPDATE SET questions = excluded.questions, updated_at = excluded.updated_at`,
    themeId,
    JSON.stringify(questions),
    Date.now()
  );
}

/**
 * Stable, dependency-free hash used to tell "the questions we seeded" apart
 * from "the questions the user imported". FNV-1a is plenty here: we only
 * compare for equality, never for security.
 */
function hashQuestions(questions: QuizQuestion[]): string {
  const text = JSON.stringify(questions);
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16);
}

/**
 * Keeps the database in sync with the bundled question files.
 *
 * Three cases per quiz:
 *  - no row yet                     → insert the bundled questions
 *  - row still matches what we seeded → the source file changed, so replace it
 *  - row differs from what we seeded  → the user imported their own questions,
 *                                       so leave them alone
 *
 * Without the middle case, editing `src/lib/quizzes/*.ts` and rebuilding would
 * have no effect on an existing install — the seed would never overwrite.
 */
export async function ensureQuizSeed(): Promise<void> {
  const db = await getDatabase();
  const settings = await getAppSettings();
  const stored = settings.quizSeedHashes ?? {};
  const nextHashes: Record<string, string> = { ...stored };
  const now = Date.now();

  for (const quiz of QUIZZES) {
    const bundledHash = hashQuestions(quiz.questions);
    const row = await db.getFirstAsync<QuizRow>(
      'SELECT theme_id, questions FROM quiz_questions WHERE theme_id = ?',
      quiz.themeId
    );

    let shouldWrite = false;

    if (!row) {
      shouldWrite = true;
    } else {
      let currentHash: string | null = null;
      try {
        const parsed = parseQuizQuestions(JSON.parse(row.questions));
        currentHash = parsed ? hashQuestions(parsed) : null;
      } catch {
        currentHash = null;
      }
      // Corrupt row, or untouched since the last seed → refresh from source.
      shouldWrite = currentHash === null || currentHash === stored[quiz.themeId];
    }

    if (shouldWrite) {
      await db.runAsync(
        `INSERT INTO quiz_questions (theme_id, questions, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(theme_id) DO UPDATE SET questions = excluded.questions, updated_at = excluded.updated_at`,
        quiz.themeId,
        JSON.stringify(quiz.questions),
        now
      );
    }

    nextHashes[quiz.themeId] = bundledHash;
  }

  if (JSON.stringify(nextHashes) !== JSON.stringify(stored)) {
    await updateAppSettings({ quizSeedHashes: nextHashes });
  }
}
