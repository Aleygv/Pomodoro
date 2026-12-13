import assert from 'node:assert/strict';
import test from 'node:test';

import {
  addDays,
  buildMonthGrid,
  formatDayTitle,
  formatMonthTitle,
  fromDateKey,
  monthDateKeyRange,
  toDateKey,
} from '../src/lib/date.ts';
import { formatClock, formatDuration, formatMinutes, formatTimeRange, pluralize } from '../src/lib/time.ts';

test('toDateKey / fromDateKey round-trip in local time', () => {
  const date = new Date(2026, 11, 14, 23, 59);
  assert.equal(toDateKey(date), '2026-12-14');
  assert.equal(fromDateKey('2026-12-14').getDate(), 14);
  assert.equal(fromDateKey('2026-12-14').getMonth(), 11);
});

test('month grid starts on Monday and has 42 cells', () => {
  const grid = buildMonthGrid(new Date(2026, 11, 1));
  assert.equal(grid.length, 42);
  // 1 December 2026 is a Tuesday, so the grid starts on Monday 30 November.
  assert.equal(toDateKey(grid[0]), '2026-11-30');
  assert.equal(grid[0].getDay(), 1);
});

test('addDays crosses month boundaries', () => {
  assert.equal(toDateKey(addDays(new Date(2026, 0, 31), 1)), '2026-02-01');
  assert.equal(toDateKey(addDays(new Date(2026, 2, 1), -1)), '2026-02-28');
});

test('month range covers first and last day', () => {
  const { startKey, endKey } = monthDateKeyRange(new Date(2026, 1, 10));
  assert.equal(startKey, '2026-02-01');
  assert.equal(endKey, '2026-02-28');
});

test('titles are localized to Russian', () => {
  assert.equal(formatMonthTitle(new Date(2026, 11, 1)), 'Декабрь 2026');
  assert.equal(formatDayTitle('2026-12-14'), '14 декабря');
});

test('clock rounds up and never goes negative', () => {
  assert.equal(formatClock(1500), '25:00');
  assert.equal(formatClock(1499.2), '25:00');
  assert.equal(formatClock(59), '00:59');
  assert.equal(formatClock(0), '00:00');
  assert.equal(formatClock(-5), '00:00');
});

test('durations are human readable', () => {
  assert.equal(formatDuration(0), '0 мин');
  assert.equal(formatDuration(30), '< 1 мин');
  assert.equal(formatDuration(43 * 60), '43 мин');
  assert.equal(formatDuration(2 * 3600 + 15 * 60), '2 ч 15 мин');
  assert.equal(formatDuration(3 * 3600), '3 ч');
  assert.equal(formatMinutes(125), '2 мин');
});

test('time range uses 24h local format', () => {
  const start = new Date(2026, 11, 14, 14, 5).getTime();
  const end = new Date(2026, 11, 14, 14, 48).getTime();
  assert.equal(formatTimeRange(start, end), '14:05 – 14:48');
});

test('russian plural forms', () => {
  const forms = ['минута', 'минуты', 'минут'] as const;
  assert.equal(pluralize(1, forms), 'минута');
  assert.equal(pluralize(3, forms), 'минуты');
  assert.equal(pluralize(5, forms), 'минут');
  assert.equal(pluralize(11, forms), 'минут');
  assert.equal(pluralize(21, forms), 'минута');
  assert.equal(pluralize(112, forms), 'минут');
});
