import { cyberpunkQuiz } from '@/lib/quizzes/cyberpunk';
import { eldenRingQuiz } from '@/lib/quizzes/eldenring';
import type { ThemeQuiz } from '@/lib/quizzes/types';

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
