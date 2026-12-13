import assert from 'node:assert/strict';
import test from 'node:test';

import {
  CATEGORY_LIMITS,
  OVERLAY_OPACITY_MAX,
  OVERLAY_OPACITY_MIN,
  categoryToInput,
  clampOverlayOpacity,
  describeCategory,
  emptyCategoryInput,
  hasCategoryInputErrors,
  inputToCategory,
  validateCategoryInput,
  type Category,
  type CategoryInput,
} from '../src/models/category.ts';

function validInput(overrides: Partial<CategoryInput> = {}): CategoryInput {
  return { ...emptyCategoryInput(), name: 'Фокус', ...overrides };
}

test('default input is valid', () => {
  const errors = validateCategoryInput(validInput());
  assert.deepEqual(errors, {});
});

test('empty and whitespace-only names are rejected', () => {
  assert.ok(validateCategoryInput(validInput({ name: '' })).name);
  assert.ok(validateCategoryInput(validInput({ name: '   ' })).name);
});

test('name length is capped by the spec', () => {
  const tooLong = 'a'.repeat(CATEGORY_LIMITS.nameMaxLength + 1);
  assert.ok(validateCategoryInput(validInput({ name: tooLong })).name);
  const atLimit = 'a'.repeat(CATEGORY_LIMITS.nameMaxLength);
  assert.equal(validateCategoryInput(validInput({ name: atLimit })).name, undefined);
});

test('duration limits follow the spec ranges', () => {
  assert.ok(validateCategoryInput(validInput({ workDurationMin: 14 })).workDurationMin);
  assert.ok(validateCategoryInput(validInput({ workDurationMin: 121 })).workDurationMin);
  assert.equal(validateCategoryInput(validInput({ workDurationMin: 15 })).workDurationMin, undefined);
  assert.equal(validateCategoryInput(validInput({ workDurationMin: 120 })).workDurationMin, undefined);

  assert.ok(validateCategoryInput(validInput({ shortBreakMin: 2 })).shortBreakMin);
  assert.ok(validateCategoryInput(validInput({ shortBreakMin: 31 })).shortBreakMin);

  assert.ok(validateCategoryInput(validInput({ cyclesCount: 0 })).cyclesCount);
  assert.ok(validateCategoryInput(validInput({ cyclesCount: 11 })).cyclesCount);
  assert.ok(validateCategoryInput(validInput({ cyclesCount: 2.5 })).cyclesCount);
});

test('long break is optional and validated only when enabled', () => {
  assert.deepEqual(validateCategoryInput(validInput({ longBreakMin: null })), {});
  assert.ok(validateCategoryInput(validInput({ longBreakMin: 4 })).longBreakMin);
});

test('hex color must be #RRGGBB or #RGB', () => {
  assert.equal(validateCategoryInput(validInput({ colorHex: '#FF6B4A' })).colorHex, undefined);
  assert.equal(validateCategoryInput(validInput({ colorHex: '#abc' })).colorHex, undefined);
  assert.ok(validateCategoryInput(validInput({ colorHex: 'red' })).colorHex);
  assert.ok(validateCategoryInput(validInput({ colorHex: '#GGGGGG' })).colorHex);
});

test('overlay opacity is clamped into 40..90%', () => {
  assert.equal(clampOverlayOpacity(0.1), OVERLAY_OPACITY_MIN);
  assert.equal(clampOverlayOpacity(0.99), OVERLAY_OPACITY_MAX);
  assert.equal(clampOverlayOpacity(0.65), 0.65);
  assert.equal(clampOverlayOpacity(Number.NaN), 0.65);
});

test('input converts to seconds and back', () => {
  const category = inputToCategory(
    validInput({ workDurationMin: 50, shortBreakMin: 10, longBreakMin: 20, cyclesCount: 4 })
  );
  assert.equal(category.workDurationSec, 3000);
  assert.equal(category.shortBreakSec, 600);
  assert.equal(category.longBreakSec, 1200);
  assert.equal(category.cyclesCount, 4);
  assert.equal(category.name, 'Фокус');

  const back = categoryToInput(category);
  assert.equal(back.workDurationMin, 50);
  assert.equal(back.longBreakMin, 20);
});

test('disabled long break is stored as null', () => {
  const category = inputToCategory(validInput({ longBreakMin: null }));
  assert.equal(category.longBreakSec, null);
  assert.equal(categoryToInput(category).longBreakMin, null);
});

test('input is normalized on save', () => {
  const category = inputToCategory(validInput({ name: '  Чтение  ', colorHex: '#abc' }));
  assert.equal(category.name, 'Чтение');
  assert.equal(category.colorHex, '#AABBCC');
  assert.equal(category.overlayOpacity, 0.65);
});

test('existing category keeps identity fields on update', () => {
  const base: Category = inputToCategory(validInput(), { id: 'fixed-id', sortOrder: 3, now: 1000 });
  const updated = inputToCategory(validInput({ name: 'Новое' }), {
    id: base.id,
    createdAt: base.createdAt,
    sortOrder: base.sortOrder,
    now: 2000,
  });
  assert.equal(updated.id, 'fixed-id');
  assert.equal(updated.createdAt, 1000);
  assert.equal(updated.updatedAt, 2000);
  assert.equal(updated.sortOrder, 3);
});

test('describeCategory renders the preset summary', () => {
  const category = inputToCategory(
    validInput({ workDurationMin: 50, shortBreakMin: 10, cyclesCount: 4 })
  );
  assert.equal(describeCategory(category), '50/10 мин · 4 цикла');
});

test('hasCategoryInputErrors detects any problem', () => {
  assert.equal(hasCategoryInputErrors({}), false);
  assert.equal(hasCategoryInputErrors({ name: 'x' }), true);
});
