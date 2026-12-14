import assert from 'node:assert/strict';
import test from 'node:test';

import {
  CYBER_QUIZ,
  QUIZ_PASS_SCORE,
  correctCount,
  isQuizComplete,
} from '../src/lib/quizQuestions.ts';

/** Builds an answer map where every question is right or wrong on purpose. */
function answersWith(correctIds: string[]): Record<string, number> {
  const map: Record<string, number> = {};
  for (const question of CYBER_QUIZ) {
    map[question.id] = correctIds.includes(question.id)
      ? question.answer
      : (question.answer + 1) % question.options.length;
  }
  return map;
}

test('every question has options and an answer inside range', () => {
  assert.ok(CYBER_QUIZ.length >= 3);
  for (const question of CYBER_QUIZ) {
    assert.ok(question.question.length > 0);
    assert.ok(question.options.length >= 2);
    assert.ok(question.answer >= 0 && question.answer < question.options.length);
    assert.equal(new Set(question.options).size, question.options.length, 'duplicate options');
  }
});

test('question ids are unique', () => {
  const ids = new Set(CYBER_QUIZ.map((question) => question.id));
  assert.equal(ids.size, CYBER_QUIZ.length);
});

test('all correct answers pass the quiz', () => {
  const all = CYBER_QUIZ.map((question) => question.id);
  assert.equal(isQuizComplete(answersWith(all)), true);
  assert.equal(correctCount(answersWith(all)), QUIZ_PASS_SCORE);
});

test('one wrong answer fails the quiz', () => {
  const allButOne = CYBER_QUIZ.slice(0, -1).map((question) => question.id);
  assert.equal(isQuizComplete(answersWith(allButOne)), false);
  assert.equal(correctCount(answersWith(allButOne)), CYBER_QUIZ.length - 1);
});

test('unanswered questions fail the quiz', () => {
  assert.equal(isQuizComplete({}), false);
  assert.equal(correctCount({}), 0);
});

test('the pass score equals the number of questions', () => {
  assert.equal(QUIZ_PASS_SCORE, CYBER_QUIZ.length);
});
