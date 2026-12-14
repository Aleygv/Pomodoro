import assert from 'node:assert/strict';
import test from 'node:test';

import {
  QUIZZES,
  correctCount,
  isQuizComplete,
  lockedQuizzes,
  parseQuizQuestions,
  quizForTheme,
  requiredCorrect,
} from '../src/lib/quizzes/index.ts';
import { THEME_IDS, palettes } from '../src/theme/palettes.ts';

/** Builds an answer map where the first `correct` questions are right. */
function answersWith(quiz: (typeof QUIZZES)[number], correct: number): Record<string, number> {
  const map: Record<string, number> = {};
  quiz.questions.forEach((question, index) => {
    map[question.id] =
      index < correct ? question.answer : (question.answer + 1) % question.options.length;
  });
  return map;
}

test('every quiz is well formed', () => {
  for (const quiz of QUIZZES) {
    assert.ok(THEME_IDS.includes(quiz.themeId), `${quiz.themeId}: unknown theme`);
    assert.ok(palettes[quiz.themeId].hidden, `${quiz.themeId}: quiz for a visible theme`);
    assert.ok(quiz.title.length > 0, `${quiz.themeId}: title`);
    assert.ok(quiz.subtitle.length > 0, `${quiz.themeId}: subtitle`);
    assert.ok(quiz.intro.length > 0, `${quiz.themeId}: intro`);
    assert.ok(quiz.questions.length > 0, `${quiz.themeId}: no questions`);
    assert.ok(quiz.passRatio > 0 && quiz.passRatio <= 1, `${quiz.themeId}: passRatio`);
  }
});

test('quiz question ids are unique inside each quiz', () => {
  for (const quiz of QUIZZES) {
    const ids = new Set(quiz.questions.map((question) => question.id));
    assert.equal(ids.size, quiz.questions.length, `${quiz.themeId}: duplicate ids`);
  }
});

test('every question has options and an answer inside range', () => {
  for (const quiz of QUIZZES) {
    for (const question of quiz.questions) {
      assert.ok(question.question.length > 0, `${question.id}: empty question`);
      assert.ok(question.options.length >= 2, `${question.id}: too few options`);
      assert.ok(question.options.length <= 6, `${question.id}: too many options`);
      assert.ok(
        question.answer >= 0 && question.answer < question.options.length,
        `${question.id}: answer out of range`
      );
      assert.equal(
        new Set(question.options).size,
        question.options.length,
        `${question.id}: duplicate options`
      );
    }
  }
});

test('each theme has at most one quiz', () => {
  const themes = QUIZZES.map((quiz) => quiz.themeId);
  assert.equal(new Set(themes).size, themes.length);
});

test('requiredCorrect follows passRatio and is never zero', () => {
  for (const quiz of QUIZZES) {
    const needed = requiredCorrect(quiz);
    assert.ok(needed >= 1, `${quiz.themeId}: needs at least one answer`);
    assert.ok(needed <= quiz.questions.length, `${quiz.themeId}: more than available`);
  }
  // 100 questions at 90 % must require exactly 90.
  assert.equal(requiredCorrect({ ...QUIZZES[0], passRatio: 0.9, questions: Array(100).fill(QUIZZES[0].questions[0]) }), 90);
});

test('a full set of correct answers passes', () => {
  for (const quiz of QUIZZES) {
    const answers = answersWith(quiz, quiz.questions.length);
    assert.equal(isQuizComplete(quiz, answers), true, `${quiz.themeId}: full set failed`);
    assert.equal(correctCount(quiz, answers), quiz.questions.length);
  }
});

test('one answer short of the threshold fails', () => {
  for (const quiz of QUIZZES) {
    const needed = requiredCorrect(quiz);
    const answers = answersWith(quiz, needed - 1);
    assert.equal(isQuizComplete(quiz, answers), false, `${quiz.themeId}: passed too easily`);
  }
});

test('unanswered questions fail the quiz', () => {
  for (const quiz of QUIZZES) {
    assert.equal(isQuizComplete(quiz, {}), false);
    assert.equal(correctCount(quiz, {}), 0);
  }
});

test('lockedQuizzes hides what is already unlocked', () => {
  const all = lockedQuizzes([]);
  assert.equal(all.length, QUIZZES.length);

  const firstTheme = QUIZZES[0].themeId;
  const remaining = lockedQuizzes([firstTheme]);
  assert.equal(remaining.length, QUIZZES.length - 1);
  assert.ok(!remaining.some((quiz) => quiz.themeId === firstTheme));

  assert.equal(lockedQuizzes(THEME_IDS as string[]).length, 0);
});

test('quizForTheme finds the right quiz and ignores unknown ids', () => {
  for (const quiz of QUIZZES) {
    assert.equal(quizForTheme(quiz.themeId)?.themeId, quiz.themeId);
  }
  assert.equal(quizForTheme('neon'), undefined);
  assert.equal(quizForTheme(''), undefined);
});

test('parseQuizQuestions accepts valid stored questions', () => {
  const stored = [
    { id: 'q1', question: 'Вопрос?', options: ['А', 'Б'], answer: 1 },
    { id: 'q2', question: 'Ещё?', options: ['А', 'Б', 'В'], answer: 0, extra: true },
  ];
  const parsed = parseQuizQuestions(stored);
  assert.ok(parsed);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].answer, 1);
  // Unknown extra fields are dropped, known ones kept.
  assert.equal((parsed[1] as Record<string, unknown>).extra, undefined);
});

test('parseQuizQuestions rejects malformed lists', () => {
  assert.equal(parseQuizQuestions(null), null);
  assert.equal(parseQuizQuestions('nope'), null);
  assert.equal(parseQuizQuestions([]), null);
  assert.equal(parseQuizQuestions([{ id: 'q1', question: '', options: ['А', 'Б'], answer: 0 }]), null);
  assert.equal(parseQuizQuestions([{ id: 'q1', question: 'В?', options: ['А'], answer: 0 }]), null);
  assert.equal(
    parseQuizQuestions([{ id: 'q1', question: 'В?', options: ['А', 'Б'], answer: 5 }]),
    null
  );
  assert.equal(
    parseQuizQuestions([{ id: 'q1', question: 'В?', options: ['А', 'А'], answer: 0 }]),
    null
  );
  assert.equal(
    parseQuizQuestions([
      { id: 'q1', question: 'В?', options: ['А', 'Б'], answer: 0 },
      { id: 'q1', question: 'Ещё?', options: ['А', 'Б'], answer: 1 },
    ]),
    null
  );
});
