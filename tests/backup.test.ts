import assert from 'node:assert/strict';
import test from 'node:test';

import { inputToCategory } from '../src/models/category.ts';
import { createSession } from '../src/models/session.ts';
import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  validateBackup,
} from '../src/lib/backupSchema.ts';

const category = inputToCategory(
  {
    name: 'Фокус',
    colorHex: '#FF6B4A',
    workDurationMin: 25,
    shortBreakMin: 5,
    longBreakMin: 15,
    cyclesCount: 4,
    backgroundImagePath: null,
    overlayOpacity: 0.65,
    backgroundLuminance: null,
  },
  { id: 'cat-1' }
);

const session = createSession({
  categoryId: 'cat-1',
  startedAt: 1_760_000_000_000,
  endedAt: 1_760_001_500_000,
  actualDurationSec: 1500,
  plannedDurationSec: 1500,
  status: 'completed',
});

function validDocument() {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: '2026-12-13T10:00:00.000Z',
    categories: [category],
    sessions: [session],
    settings: {
      soundEnabled: true,
      hapticsEnabled: false,
      partialThresholdSec: 120,
      lastSelectedCategoryId: 'cat-1',
    },
  };
}

test('accepts a well-formed backup', () => {
  const result = validateBackup(validDocument());
  assert.equal(result.ok, true);
  if (!result.ok) return;

  assert.equal(result.document.categories.length, 1);
  assert.equal(result.document.sessions.length, 1);
  assert.equal(result.document.categories[0].name, 'Фокус');
  assert.equal(result.document.settings.hapticsEnabled, false);
});

test('rejects non-objects and foreign files', () => {
  assert.equal(validateBackup(null).ok, false);
  assert.equal(validateBackup('text').ok, false);
  assert.equal(validateBackup([]).ok, false);
  assert.equal(validateBackup({ format: 'other-app' }).ok, false);
});

test('rejects backups from a newer app version', () => {
  const doc = validDocument();
  doc.version = BACKUP_VERSION + 1;
  const result = validateBackup(doc);
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /более новой версией/);
});

test('requires arrays for categories and sessions', () => {
  const doc = validDocument() as Record<string, unknown>;
  doc.categories = 'nope';
  assert.equal(validateBackup(doc).ok, false);

  const doc2 = validDocument() as Record<string, unknown>;
  doc2.sessions = null;
  assert.equal(validateBackup(doc2).ok, false);
});

test('rejects invalid category colors and cycles', () => {
  const badColor = validDocument();
  badColor.categories = [{ ...category, colorHex: 'red' }];
  const colorResult = validateBackup(badColor);
  assert.equal(colorResult.ok, false);
  if (!colorResult.ok) assert.match(colorResult.error, /цвет/);

  const badCycles = validDocument();
  badCycles.categories = [{ ...category, cyclesCount: 0 }];
  assert.equal(validateBackup(badCycles).ok, false);
});

test('rejects overlay opacity outside 0..1', () => {
  const doc = validDocument();
  doc.categories = [{ ...category, overlayOpacity: 1.5 }];
  const result = validateBackup(doc);
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /оверлея/);
});

test('rejects sessions pointing at unknown categories', () => {
  const doc = validDocument();
  doc.sessions = [{ ...session, categoryId: 'ghost' }];
  const result = validateBackup(doc);
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /несуществующую категорию/);
});

test('rejects sessions ending before they start', () => {
  const doc = validDocument();
  doc.sessions = [{ ...session, endedAt: session.startedAt - 1000 }];
  assert.equal(validateBackup(doc).ok, false);
});

test('rejects unknown status and phase', () => {
  const badStatus = validDocument();
  badStatus.sessions = [{ ...session, status: 'cancelled' as never }];
  assert.equal(validateBackup(badStatus).ok, false);

  const badPhase = validDocument();
  badPhase.sessions = [{ ...session, phase: 'nap' as never }];
  assert.equal(validateBackup(badPhase).ok, false);
});

test('rejects malformed date keys', () => {
  const doc = validDocument();
  doc.sessions = [{ ...session, dateKey: '13.12.2026' }];
  const result = validateBackup(doc);
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /ГГГГ-ММ-ДД/);
});

test('rejects duplicate identifiers', () => {
  const dupCategories = validDocument();
  dupCategories.categories = [category, { ...category }];
  assert.equal(validateBackup(dupCategories).ok, false);

  const dupSessions = validDocument();
  dupSessions.sessions = [session, { ...session }];
  assert.equal(validateBackup(dupSessions).ok, false);
});

test('fills defaults when settings are missing', () => {
  const doc = validDocument() as Record<string, unknown>;
  delete doc.settings;
  const result = validateBackup(doc);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.document.settings.soundEnabled, true);
  assert.equal(result.document.settings.partialThresholdSec, 120);
});

test('accepts an empty history', () => {
  const doc = validDocument();
  doc.sessions = [];
  const result = validateBackup(doc);
  assert.equal(result.ok, true);
});

test('phase defaults to focus when omitted', () => {
  const doc = validDocument() as Record<string, unknown>;
  const { phase, ...withoutPhase } = session;
  doc.sessions = [withoutPhase];
  const result = validateBackup(doc);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.document.sessions[0].phase, 'focus');
});

test('quiz questions are optional in a backup', () => {
  const result = validateBackup(validDocument());
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.document.quizzes, undefined);
});

test('valid quiz questions survive validation', () => {
  const doc = validDocument() as Record<string, unknown>;
  doc.quizzes = {
    cyberpunk: [
      { id: 'a', question: 'Вопрос?', options: ['А', 'Б'], answer: 1 },
    ],
  };
  const result = validateBackup(doc);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.document.quizzes?.cyberpunk.length, 1);
  assert.equal(result.document.quizzes?.cyberpunk[0].answer, 1);
});

test('malformed quiz questions are rejected with a reason', () => {
  const bad = validDocument() as Record<string, unknown>;
  bad.quizzes = { cyberpunk: [{ id: 'a', question: 'Вопрос?', options: ['А'], answer: 0 }] };
  const result = validateBackup(bad);
  assert.equal(result.ok, false);
  if (!result.ok) assert.ok(result.error.length > 0);

  const unknownTheme = validDocument() as Record<string, unknown>;
  unknownTheme.quizzes = { neon: [] };
  assert.equal(validateBackup(unknownTheme).ok, false);

  const notObject = validDocument() as Record<string, unknown>;
  notObject.quizzes = [];
  assert.equal(validateBackup(notObject).ok, false);
});