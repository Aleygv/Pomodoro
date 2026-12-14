import assert from 'node:assert/strict';
import test from 'node:test';

import { buildYearWeeks, buildWeek, startOfWeek, toDateKey, weekDateKeyRange } from '../src/lib/date.ts';
import {
  GOAL_LIMITS,
  createGoal,
  defaultDeadlineKey,
  hasGoalInputErrors,
  isGoalReached,
  validateGoalInput,
  withProgress,
  type GoalInput,
} from '../src/models/goal.ts';

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 3600;

const category = { id: 'cat-1', name: 'Код', colorHex: '#FF6B4A' };

function futureKey(days: number, from = new Date(2026, 11, 14)): string {
  const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + days);
  return toDateKey(date);
}

function validInput(overrides: Partial<GoalInput> = {}): GoalInput {
  return {
    title: '50 часов практики',
    categoryId: 'cat-1',
    targetHours: 50,
    deadlineKey: futureKey(30),
    ...overrides,
  };
}

test('week starts on Monday', () => {
  // 14 December 2026 is a Monday.
  assert.equal(toDateKey(startOfWeek(new Date(2026, 11, 14))), '2026-12-14');
  assert.equal(toDateKey(startOfWeek(new Date(2026, 11, 16))), '2026-12-14');
  assert.equal(toDateKey(startOfWeek(new Date(2026, 11, 20))), '2026-12-14');
  assert.equal(toDateKey(startOfWeek(new Date(2026, 11, 21))), '2026-12-21');
});

test('week has seven days and a correct key range', () => {
  const week = buildWeek(new Date(2026, 11, 16));
  assert.equal(week.length, 7);
  assert.equal(toDateKey(week[0]), '2026-12-14');
  assert.equal(toDateKey(week[6]), '2026-12-20');
  assert.deepEqual(weekDateKeyRange(new Date(2026, 11, 16)), {
    startKey: '2026-12-14',
    endKey: '2026-12-20',
  });
});

test('year grid covers every day of the year, week by week', () => {
  const weeks = buildYearWeeks(2026);
  assert.ok(weeks.length >= 52);
  for (const week of weeks) {
    assert.equal(week.length, 7);
    assert.equal(week[0].getDay(), 1);
  }

  const allKeys = new Set(weeks.flat().map(toDateKey));
  assert.ok(allKeys.has('2026-01-01'));
  assert.ok(allKeys.has('2026-12-31'));
  // Leap-year day is present too.
  assert.ok(new Set(buildYearWeeks(2024).flat().map(toDateKey)).has('2024-02-29'));
});

test('goal input validates title, category, hours and deadline', () => {
  assert.deepEqual(validateGoalInput(validInput()), {});

  assert.ok(validateGoalInput(validInput({ title: '   ' })).title);
  assert.ok(validateGoalInput(validInput({ title: 'a'.repeat(GOAL_LIMITS.titleMaxLength + 1) })).title);
  assert.ok(validateGoalInput(validInput({ categoryId: null })).categoryId);
  assert.ok(validateGoalInput(validInput({ targetHours: 0 })).targetHours);
  assert.ok(validateGoalInput(validInput({ targetHours: 5000 })).targetHours);
  assert.ok(validateGoalInput(validInput({ deadlineKey: '14.12.2026' })).deadlineKey);
  assert.ok(validateGoalInput(validInput({ deadlineKey: futureKey(-1) })).deadlineKey);
  assert.ok(validateGoalInput(validInput({ deadlineKey: futureKey(0) })).deadlineKey);
});

test('default deadline is in the future', () => {
  const key = defaultDeadlineKey(new Date(2026, 11, 14));
  assert.ok(validateGoalInput(validInput({ deadlineKey: key }), new Date(2026, 11, 14)).deadlineKey === undefined);
});

test('createGoal snapshots category data and converts hours to seconds', () => {
  const now = Date.UTC(2026, 11, 14);
  const goal = createGoal(validInput({ targetHours: 50 }), category, { id: 'g1', now });
  assert.equal(goal.id, 'g1');
  assert.equal(goal.targetSec, 50 * HOUR);
  assert.equal(goal.categoryName, 'Код');
  assert.equal(goal.categoryColorHex, '#FF6B4A');
  assert.equal(goal.status, 'active');
  assert.equal(goal.completedAt, null);
});

test('progress and remaining time are derived from stored seconds', () => {
  const createdAt = Date.UTC(2026, 11, 1);
  const goal = createGoal(validInput({ targetHours: 10 }), category, { id: 'g1', now: createdAt });
  const progress = withProgress(goal, 5 * HOUR, createdAt + 5 * DAY);

  assert.equal(progress.progressSec, 5 * HOUR);
  assert.equal(progress.ratio, 0.5);
  assert.equal(progress.remainingSec, 5 * HOUR);
  assert.equal(progress.dailyPaceSec, HOUR);
  assert.equal(isGoalReached(progress), false);
});

test('progress is clamped to the target', () => {
  const goal = createGoal(validInput({ targetHours: 10 }), category, { id: 'g1', now: 0 });
  const progress = withProgress(goal, 20 * HOUR, DAY);
  assert.equal(progress.ratio, 1);
  assert.equal(progress.remainingSec, 0);
  assert.equal(isGoalReached(progress), true);
});

test('overdue goal reports negative days left', () => {
  const now = Date.UTC(2026, 11, 20);
  const goal = createGoal(validInput({ deadlineKey: '2026-12-15' }), category, {
    id: 'g1',
    now: Date.UTC(2026, 11, 1),
  });
  const progress = withProgress(goal, 0, now);
  assert.ok(progress.daysLeft < 0);
});

test('behind-schedule detection uses the projection', () => {
  const createdAt = Date.UTC(2026, 11, 1);
  const goal = createGoal(validInput({ targetHours: 100, deadlineKey: '2026-12-11' }), category, {
    id: 'g1',
    now: createdAt,
  });

  // Slow pace: 1 hour over 10 days, 99 hours to go.
  const slow = withProgress(goal, HOUR, createdAt + 10 * DAY);
  assert.equal(slow.behindSchedule, true);
  assert.ok(slow.projectedFinishAt !== null);

  // No progress at all: no projection, no false "behind" flag.
  const idle = withProgress(goal, 0, createdAt + 10 * DAY);
  assert.equal(idle.projectedFinishAt, null);
  assert.equal(idle.behindSchedule, false);
});

test('hasGoalInputErrors detects any problem', () => {
  assert.equal(hasGoalInputErrors({}), false);
  assert.equal(hasGoalInputErrors({ title: 'x' }), true);
});
