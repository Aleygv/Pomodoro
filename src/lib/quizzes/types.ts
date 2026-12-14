import type { ThemeId } from '@/theme/palettes';

export type QuizQuestion = {
  id: string;
  question: string;
  options: string[];
  /** Zero-based index into `options`. */
  answer: number;
};

export type ThemeQuiz = {
  /** Theme this quiz unlocks. */
  themeId: ThemeId;
  /** Card title in settings. */
  title: string;
  /** Card subtitle in settings. */
  subtitle: string;
  /** Intro line shown on the quiz screen. */
  intro: string;
  /**
   * Fraction of questions that must be answered correctly, 0..1.
   *
   * `1` means every single question. A 100-question quiz is practically
   * impossible to ace, so long quizzes should use something like `0.9`.
   */
  passRatio: number;
  questions: QuizQuestion[];
};
