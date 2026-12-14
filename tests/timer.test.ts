import assert from 'node:assert/strict';
import test from 'node:test';

import { inputToCategory } from '../src/models/category.ts';
import {
  POMODORO_COMPLETE_RATIO,
  advancePhase,
  countsAsPomodoro,
  createIdleTimer,
  currentPomodoroNumber,
  durationForPhase,
  elapsedMsAt,
  finishFocusEarly,
  isBreakPhase,
  isExpired,
  minimumRecordableSec,
  pauseTimer,
  progressAt,
  remainingMsAt,
  resetCurrentPhase,
  resetSeries,
  skipBreak,
  startTimer,
  switchCategory,
} from '../src/models/timer.ts';

const MIN = 60_000;

function makeCategory(overrides: Partial<Parameters<typeof inputToCategory>[0]> = {}) {
  return inputToCategory({
    name: 'Фокус',
    colorHex: '#FF6B4A',
    workDurationMin: 25,
    shortBreakMin: 5,
    longBreakMin: 15,
    cyclesCount: 4,
    backgroundImagePath: null,
    overlayOpacity: 0.65,
    backgroundLuminance: null,
    ...overrides,
  });
}

const category = makeCategory();

test('idle timer starts at the beginning of the first pomodoro', () => {
  const timer = createIdleTimer(category);
  assert.equal(timer.phase, 'focus');
  assert.equal(timer.status, 'idle');
  assert.equal(timer.completedInSeries, 0);
  assert.equal(timer.remainingMs, 25 * MIN);
  assert.equal(currentPomodoroNumber(timer, category), 1);
});

test('start fixes targetEndTime from the remaining time', () => {
  const timer = createIdleTimer(category);
  const started = startTimer(timer, 1_000_000);
  assert.equal(started.status, 'running');
  assert.equal(started.targetEndTime, 1_000_000 + 25 * MIN);
  assert.equal(started.phaseStartedAt, 1_000_000);
});

test('remaining time is derived from targetEndTime, not from ticks', () => {
  const started = startTimer(createIdleTimer(category), 0);
  assert.equal(remainingMsAt(started, 0), 25 * MIN);
  assert.equal(remainingMsAt(started, 5 * MIN), 20 * MIN);
  // Simulates a long background gap: the result is still exact.
  assert.equal(remainingMsAt(started, 25 * MIN + 90_000), 0);
});

test('pausing freezes remaining time and resumes from it', () => {
  const started = startTimer(createIdleTimer(category), 0);
  const paused = pauseTimer(started, 10 * MIN);

  assert.equal(paused.status, 'paused');
  assert.equal(paused.targetEndTime, null);
  assert.equal(paused.remainingMs, 15 * MIN);

  // Time keeps flowing outside, the paused value does not change.
  assert.equal(remainingMsAt(paused, 60 * MIN), 15 * MIN);

  const resumed = startTimer(paused, 60 * MIN);
  assert.equal(resumed.targetEndTime, 75 * MIN);
});

test('pausing twice is a no-op', () => {
  const started = startTimer(createIdleTimer(category), 0);
  const paused = pauseTimer(started, MIN);
  assert.deepEqual(pauseTimer(paused, 5 * MIN), paused);
});

test('expiry only triggers while running', () => {
  const started = startTimer(createIdleTimer(category), 0);
  assert.equal(isExpired(started, 24 * MIN), false);
  assert.equal(isExpired(started, 25 * MIN), true);
  assert.equal(isExpired(pauseTimer(started, MIN), 99 * MIN), false);
});

test('elapsed time excludes pauses and progress is clamped', () => {
  const started = startTimer(createIdleTimer(category), 0);
  assert.equal(elapsedMsAt(started, 10 * MIN), 10 * MIN);
  assert.equal(progressAt(started, 12.5 * MIN), 0.5);

  const paused = pauseTimer(started, 5 * MIN);
  // 5 minutes worked, then paused for an hour.
  assert.equal(elapsedMsAt(paused, 65 * MIN), 5 * MIN);
  assert.ok(Math.abs(progressAt(paused, 65 * MIN) - 0.2) < 1e-9);
  assert.equal(progressAt(started, 999 * MIN), 1);
});

test('focus advances to a short break inside the series', () => {
  const timer = { ...createIdleTimer(category), completedInSeries: 0 };
  const next = advancePhase(timer, category);
  assert.equal(next.phase, 'short_break');
  assert.equal(next.completedInSeries, 1);
  assert.equal(next.status, 'idle');
  assert.equal(next.remainingMs, 5 * MIN);
});

test('the last pomodoro of a series leads to a long break', () => {
  const timer = { ...createIdleTimer(category), completedInSeries: 3 };
  const next = advancePhase(timer, category);
  assert.equal(next.phase, 'long_break');
  assert.equal(next.remainingMs, 15 * MIN);
});

test('long break finishes the series and resets the counter', () => {
  const timer = { ...createIdleTimer(category), phase: 'long_break' as const, completedInSeries: 4 };
  const next = advancePhase(timer, category);
  assert.equal(next.phase, 'focus');
  assert.equal(next.completedInSeries, 0);
  assert.equal(next.remainingMs, 25 * MIN);
});

test('without a long break the series restarts right after the last pomodoro', () => {
  const noLongBreak = makeCategory({ longBreakMin: null });
  const timer = { ...createIdleTimer(noLongBreak), completedInSeries: 3 };
  const next = advancePhase(timer, noLongBreak);
  assert.equal(next.phase, 'focus');
  assert.equal(next.completedInSeries, 0);
});

test('a short break returns to the next focus in the same series', () => {
  const timer = { ...createIdleTimer(category), phase: 'short_break' as const, completedInSeries: 2 };
  const next = advancePhase(timer, category);
  assert.equal(next.phase, 'focus');
  assert.equal(next.completedInSeries, 2);
  assert.equal(currentPomodoroNumber(next, category), 3);
});

test('early finish resets the current phase without burning the series', () => {
  const timer = {
    ...startTimer(createIdleTimer(category), 0),
    completedInSeries: 2,
  };
  const reset = resetCurrentPhase(timer, category);
  assert.equal(reset.status, 'idle');
  assert.equal(reset.phase, 'focus');
  assert.equal(reset.completedInSeries, 2);
  assert.equal(reset.remainingMs, 25 * MIN);
  assert.equal(reset.phaseStartedAt, null);
});

test('skipping a break goes straight to focus', () => {
  const timer = { ...createIdleTimer(category), phase: 'long_break' as const, completedInSeries: 4 };
  const next = skipBreak(timer, category);
  assert.equal(next.phase, 'focus');
  assert.equal(next.completedInSeries, 4);
});

test('pomodoro number never exceeds the cycle count', () => {
  const timer = { ...createIdleTimer(category), completedInSeries: 9 };
  assert.equal(currentPomodoroNumber(timer, category), 4);
});

test('changing category keeps progress only when idle', () => {
  const other = makeCategory({ name: 'Чтение', workDurationMin: 50, colorHex: '#34D399' });
  const idle = createIdleTimer(category);
  const switched = switchCategory(idle, other);
  assert.equal(switched.categoryId, other.id);
  assert.equal(switched.remainingMs, 50 * MIN);

  const running = startTimer(idle, 0);
  const kept = switchCategory(running, other);
  assert.equal(kept.categoryId, other.id);
  assert.equal(kept.remainingMs, running.remainingMs);
});

test('switching to the same category is a no-op', () => {
  const timer = createIdleTimer(category);
  assert.equal(switchCategory(timer, category), timer);
});

test('phase durations follow the category preset', () => {
  assert.equal(durationForPhase(category, 'focus'), 25 * MIN);
  assert.equal(durationForPhase(category, 'short_break'), 5 * MIN);
  assert.equal(durationForPhase(category, 'long_break'), 15 * MIN);

  const noLong = makeCategory({ longBreakMin: null });
  assert.equal(durationForPhase(noLong, 'long_break'), 5 * MIN);
});

test('break phases are detected', () => {
  assert.equal(isBreakPhase('focus'), false);
  assert.equal(isBreakPhase('short_break'), true);
  assert.equal(isBreakPhase('long_break'), true);
});

// --- Early finish thresholds -------------------------------------------------

test('recording floor is half the interval or the absolute minimum', () => {
  // 50-minute pomodoro: half is 25 min, well above the 2-minute floor.
  assert.equal(minimumRecordableSec(3000, 120), 1500);
  // 15-minute pomodoro: half is 7.5 min, still above the floor.
  assert.equal(minimumRecordableSec(900, 120), 450);
  // Short interval: the absolute minimum wins.
  assert.equal(minimumRecordableSec(120, 120), 120);
});

test('five minutes of a fifty-minute pomodoro is not recordable', () => {
  const planned = 3000;
  const floor = minimumRecordableSec(planned, 120);
  assert.ok(5 * 60 < floor, '5 min must be below the floor');
  assert.ok(25 * 60 >= floor, '25 min must reach the floor');
});

test('a pomodoro counts from 85% of the interval', () => {
  const planned = 3000; // 50 min
  assert.equal(countsAsPomodoro(48 * 60, planned), true);
  assert.equal(countsAsPomodoro(42 * 60, planned), false); // 84%
  assert.equal(countsAsPomodoro(43 * 60, planned), true); // 86%
  assert.equal(countsAsPomodoro(30 * 60, planned), false);
  assert.equal(countsAsPomodoro(0, planned), false);
  assert.equal(countsAsPomodoro(10, 0), false);
});

test('the 85% boundary is inclusive', () => {
  const planned = 1000;
  assert.equal(countsAsPomodoro(850, planned), true);
  assert.equal(countsAsPomodoro(849, planned), false);
});

test('finishing early below the threshold restarts the same pomodoro', () => {
  const timer = { ...startTimer(createIdleTimer(category), 0), completedInSeries: 2 };
  const next = finishFocusEarly(timer, category, false);

  assert.equal(next.phase, 'focus');
  assert.equal(next.completedInSeries, 2);
  assert.equal(next.status, 'idle');
  assert.equal(next.remainingMs, 25 * MIN);
});

test('finishing early above the threshold advances the series', () => {
  const timer = { ...startTimer(createIdleTimer(category), 0), completedInSeries: 1 };
  const next = finishFocusEarly(timer, category, true);

  // Same behaviour as a natural completion: the series grows, a break follows.
  assert.equal(next.phase, 'short_break');
  assert.equal(next.completedInSeries, 2);
  assert.equal(next.status, 'idle');
});

test('a counted pomodoro on the last step leads to the long break', () => {
  const timer = { ...startTimer(createIdleTimer(category), 0), completedInSeries: 3 };
  const next = finishFocusEarly(timer, category, true);
  assert.equal(next.phase, 'long_break');
  assert.equal(next.completedInSeries, 4);
});

test('a counted pomodoro without a long break restarts the series', () => {
  const noLongBreak = makeCategory({ longBreakMin: null });
  const timer = { ...startTimer(createIdleTimer(noLongBreak), 0), completedInSeries: 3 };
  const next = finishFocusEarly(timer, noLongBreak, true);
  assert.equal(next.phase, 'focus');
  assert.equal(next.completedInSeries, 0);
});

// --- Series reset ------------------------------------------------------------

test('resetting the series goes back to the first pomodoro', () => {
  const timer = { ...createIdleTimer(category), completedInSeries: 3 };
  const next = resetSeries(timer, category);

  assert.equal(next.phase, 'focus');
  assert.equal(next.completedInSeries, 0);
  assert.equal(next.status, 'idle');
  assert.equal(next.remainingMs, 25 * MIN);
  assert.equal(currentPomodoroNumber(next, category), 1);
});

test('resetting the series stops a running timer', () => {
  const timer = { ...startTimer(createIdleTimer(category), 0), completedInSeries: 2 };
  const next = resetSeries(timer, category);

  assert.equal(next.status, 'idle');
  assert.equal(next.targetEndTime, null);
  assert.equal(next.remainingMs, 25 * MIN);
});

test('resetting the series clears a long-break phase', () => {
  const timer = { ...createIdleTimer(category), phase: 'long_break' as const, completedInSeries: 4 };
  const next = resetSeries(timer, category);
  assert.equal(next.phase, 'focus');
  assert.equal(next.completedInSeries, 0);
});
