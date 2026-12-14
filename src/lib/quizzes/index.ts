import { cyberpunkQuiz } from '@/lib/quizzes/cyberpunk';
import { eldenRingQuiz } from '@/lib/quizzes/eldenring';
import type { QuizQuestion, ThemeQuiz } from '@/lib/quizzes/types';

export type { QuizQuestion, ThemeQuiz } from '@/lib/quizzes/types';

/**
 * Every easter-egg quiz, in the order the settings screen lists them.
 * Adding a quiz means adding one file and one line here.
 */
export const QUIZZES: readonly ThemeQuiz[] = [cyberpunkQuiz, eldenRingQuiz];

export function quizForTheme(themeId: string): ThemeQuiz | undefined {
  return QUIZZES.find((quiz) => quiz.themeId === themeId);
}

/** Quizzes the user has not solved yet, so settings only shows what is useful. */
export function lockedQuizzes(unlockedThemeIds: readonly string[]): ThemeQuiz[] {
  return QUIZZES.filter((quiz) => !unlockedThemeIds.includes(quiz.themeId));
}

/** How many correct answers are needed to pass. Always at least one. */
export function requiredCorrect(quiz: ThemeQuiz): number {
  const ratio = Math.min(1, Math.max(0, quiz.passRatio));
  return Math.max(1, Math.ceil(quiz.questions.length * ratio));
}

export function correctCount(quiz: ThemeQuiz, answers: Record<string, number>): number {
  return quiz.questions.filter((question) => answers[question.id] === question.answer).length;
}

export function isQuizComplete(quiz: ThemeQuiz, answers: Record<string, number>): boolean {
  return correctCount(quiz, answers) >= requiredCorrect(quiz);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Validates a question list coming from the database or an imported backup.
 *
 * Returns `null` on any structural problem rather than throwing, so callers can
 * fall back to the bundled defaults instead of showing a broken quiz.
 */
export function parseQuizQuestions(value: unknown): QuizQuestion[] | null {
  if (!Array.isArray(value) || value.length === 0) {
    return null;
  }

  const questions: QuizQuestion[] = [];
  const ids = new Set<string>();

  for (const item of value) {
    if (!isRecord(item)) return null;

    const id = typeof item.id === 'string' && item.id.trim().length > 0 ? item.id : null;
    const question =
      typeof item.question === 'string' && item.question.trim().length > 0 ? item.question : null;
    const options = Array.isArray(item.options)
      ? item.options.filter((option): option is string => typeof option === 'string' && option.trim().length > 0)
      : null;
    const answer =
      typeof item.answer === 'number' && Number.isInteger(item.answer) ? item.answer : null;

    if (!id || !question || !options || answer === null) return null;
    if (options.length < 2 || options.length > 6) return null;
    if (answer < 0 || answer >= options.length) return null;
    if (new Set(options).size !== options.length) return null;
    if (ids.has(id)) return null;

    ids.add(id);
    questions.push({ id, question, options, answer });
  }

  return questions;
}
