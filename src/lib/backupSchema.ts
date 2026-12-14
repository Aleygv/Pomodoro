import type { Category } from '@/models/category';
import { DEFAULT_SETTINGS, type AppSettings } from '@/models/settings';
import type { Session, SessionPhase, SessionStatus } from '@/models/session';
import { parseQuizQuestions, type QuizQuestion } from '@/lib/quizzes';
import { QUIZZES } from '@/lib/quizzes';
import { isValidHexColor } from '@/theme';
import { palettes, isThemeId } from '@/theme/palettes';

export const BACKUP_FORMAT = 'pomodoro-oled-backup';
export const BACKUP_VERSION = 1;
const MAX_SESSIONS = 200_000;

export type BackupDocument = {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
  categories: Category[];
  sessions: Session[];
  settings: AppSettings;
  /**
   * Quiz questions per theme. Optional so older backups stay valid; when
   * present, importing replaces the stored questions and lets the user edit
   * them in a text editor without rebuilding the app.
   */
  quizzes?: Record<string, QuizQuestion[]>;
};

class ValidationError extends Error {}

function fail(message: string): never {
  throw new ValidationError(message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.length === 0) {
    fail(`Поле «${field}» должно быть непустой строкой`);
  }
  return value;
}

function readNonNegativeNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    fail(`Поле «${field}» должно быть неотрицательным числом`);
  }
  return value;
}

const SESSION_STATUSES: readonly SessionStatus[] = ['completed', 'partial'];
const SESSION_PHASES: readonly SessionPhase[] = ['focus', 'short_break', 'long_break'];
const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

function parseCategory(value: unknown, index: number): Category {
  if (!isRecord(value)) {
    fail(`Категория №${index + 1} должна быть объектом`);
  }

  const colorHex = readString(value.colorHex, `categories[${index}].colorHex`);
  if (!isValidHexColor(colorHex)) {
    fail(`Категория №${index + 1}: некорректный цвет «${colorHex}»`);
  }

  const cyclesCount = readNonNegativeNumber(value.cyclesCount, `categories[${index}].cyclesCount`);
  if (!Number.isInteger(cyclesCount) || cyclesCount < 1) {
    fail(`Категория №${index + 1}: количество циклов должно быть целым числом ≥ 1`);
  }

  const overlayOpacity = readNonNegativeNumber(
    value.overlayOpacity,
    `categories[${index}].overlayOpacity`
  );
  if (overlayOpacity > 1) {
    fail(`Категория №${index + 1}: прозрачность оверлея должна быть в диапазоне 0–1`);
  }

  const longBreakSec =
    value.longBreakSec === null || value.longBreakSec === undefined
      ? null
      : readNonNegativeNumber(value.longBreakSec, `categories[${index}].longBreakSec`);

  const backgroundImagePath =
    value.backgroundImagePath === null || value.backgroundImagePath === undefined
      ? null
      : readString(value.backgroundImagePath, `categories[${index}].backgroundImagePath`);

  // Optional: older backups predate brightness measurement.
  let backgroundLuminance: number | null = null;
  if (typeof value.backgroundLuminance === 'number' && Number.isFinite(value.backgroundLuminance)) {
    backgroundLuminance = Math.min(1, Math.max(0, value.backgroundLuminance));
  }

  return {
    id: readString(value.id, `categories[${index}].id`),
    name: readString(value.name, `categories[${index}].name`).trim(),
    colorHex,
    workDurationSec: readNonNegativeNumber(
      value.workDurationSec,
      `categories[${index}].workDurationSec`
    ),
    shortBreakSec: readNonNegativeNumber(
      value.shortBreakSec,
      `categories[${index}].shortBreakSec`
    ),
    longBreakSec,
    cyclesCount,
    backgroundImagePath,
    overlayOpacity,
    backgroundLuminance,
    createdAt: readNonNegativeNumber(value.createdAt, `categories[${index}].createdAt`),
    updatedAt: readNonNegativeNumber(value.updatedAt, `categories[${index}].updatedAt`),
    sortOrder:
      value.sortOrder === undefined
        ? index
        : readNonNegativeNumber(value.sortOrder, `categories[${index}].sortOrder`),
  };
}

function parseSession(value: unknown, index: number, categoryIds: Set<string>): Session {
  if (!isRecord(value)) {
    fail(`Сессия №${index + 1} должна быть объектом`);
  }

  const status = String(value.status);
  if (!SESSION_STATUSES.includes(status as SessionStatus)) {
    fail(`Сессия №${index + 1}: неизвестный статус «${status}»`);
  }

  const phaseValue = value.phase === undefined ? 'focus' : String(value.phase);
  if (!SESSION_PHASES.includes(phaseValue as SessionPhase)) {
    fail(`Сессия №${index + 1}: неизвестная фаза «${phaseValue}»`);
  }

  const startedAt = readNonNegativeNumber(value.startedAt, `sessions[${index}].startedAt`);
  const endedAt = readNonNegativeNumber(value.endedAt, `sessions[${index}].endedAt`);
  if (endedAt < startedAt) {
    fail(`Сессия №${index + 1}: окончание раньше начала`);
  }

  const dateKey = readString(value.dateKey, `sessions[${index}].dateKey`);
  if (!DATE_KEY.test(dateKey)) {
    fail(`Сессия №${index + 1}: дата должна быть в формате ГГГГ-ММ-ДД`);
  }

  const categoryId = readString(value.categoryId, `sessions[${index}].categoryId`);
  if (!categoryIds.has(categoryId)) {
    fail(`Сессия №${index + 1} ссылается на несуществующую категорию`);
  }

  return {
    id: readString(value.id, `sessions[${index}].id`),
    categoryId,
    startedAt,
    endedAt,
    actualDurationSec: readNonNegativeNumber(
      value.actualDurationSec,
      `sessions[${index}].actualDurationSec`
    ),
    plannedDurationSec: readNonNegativeNumber(
      value.plannedDurationSec,
      `sessions[${index}].plannedDurationSec`
    ),
    status: status as SessionStatus,
    phase: phaseValue as SessionPhase,
    dateKey,
  };
}

function parseSettings(value: unknown): AppSettings {
  if (!isRecord(value)) {
    return { ...DEFAULT_SETTINGS };
  }

  const unlockedThemeIds = parseUnlockedThemes(value);
  const requestedTheme = isThemeId(value.themeId) ? value.themeId : DEFAULT_SETTINGS.themeId;
  // A locked theme must not arrive active from a hand-edited backup; the quiz
  // is the only way in.
  const themeId =
    palettes[requestedTheme].hidden && !unlockedThemeIds.includes(requestedTheme)
      ? DEFAULT_SETTINGS.themeId
      : requestedTheme;

  return {
    soundEnabled:
      typeof value.soundEnabled === 'boolean' ? value.soundEnabled : DEFAULT_SETTINGS.soundEnabled,
    hapticsEnabled:
      typeof value.hapticsEnabled === 'boolean'
        ? value.hapticsEnabled
        : DEFAULT_SETTINGS.hapticsEnabled,
    partialThresholdSec:
      typeof value.partialThresholdSec === 'number' &&
      Number.isFinite(value.partialThresholdSec) &&
      value.partialThresholdSec > 0
        ? Math.round(value.partialThresholdSec)
        : DEFAULT_SETTINGS.partialThresholdSec,
    lastSelectedCategoryId:
      typeof value.lastSelectedCategoryId === 'string' || value.lastSelectedCategoryId === null
        ? (value.lastSelectedCategoryId as string | null)
        : null,
    onboardingCompleted:
      typeof value.onboardingCompleted === 'boolean'
        ? value.onboardingCompleted
        : DEFAULT_SETTINGS.onboardingCompleted,
    themeId,
    unlockedThemeIds,
    // Internal bookkeeping; never restored from a file.
    quizSeedHashes: null,
  };
}

/**
 * Reads the unlocked-theme list from a backup, accepting the pre-list format
 * where a single `cyberThemeUnlocked` boolean was stored.
 */
function parseUnlockedThemes(value: Record<string, unknown>): string[] {
  const list = Array.isArray(value.unlockedThemeIds)
    ? value.unlockedThemeIds.filter((id): id is string => typeof id === 'string' && isThemeId(id))
    : [];
  if (list.length > 0) {
    return Array.from(new Set(list));
  }
  return value.cyberThemeUnlocked === true ? ['cyberpunk'] : [];
}

/**
 * Reads quiz overrides from a backup. Unknown theme ids and malformed lists are
 * rejected with a clear message rather than silently dropped, because a broken
 * quiz is worse than a failed import.
 */
function parseQuizzes(value: unknown): Record<string, QuizQuestion[]> | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!isRecord(value)) {
    fail('Поле «quizzes» должно быть объектом');
  }

  const knownThemes = new Set<string>(QUIZZES.map((quiz) => quiz.themeId));
  const result: Record<string, QuizQuestion[]> = {};

  for (const [themeId, raw] of Object.entries(value)) {
    if (!knownThemes.has(themeId)) {
      fail(`Викторина для темы «${themeId}» неизвестна этой версии приложения`);
    }
    const questions = parseQuizQuestions(raw);
    if (!questions) {
      fail(`Викторина «${themeId}»: вопросы имеют неверный формат`);
    }
    result[themeId] = questions;
  }

  return result;
}

/** Strict structural validation: anything unexpected is reported, never silently kept. */
export function validateBackup(
  input: unknown
): { ok: true; document: BackupDocument } | { ok: false; error: string } {
  try {
    if (!isRecord(input)) {
      fail('Файл не содержит JSON-объект');
    }
    if (input.format !== BACKUP_FORMAT) {
      fail('Это не резервная копия Pomodoro OLED');
    }

    const version = input.version;
    if (typeof version !== 'number' || !Number.isFinite(version) || version < 1) {
      fail('Не указана версия формата резервной копии');
    }
    if (version > BACKUP_VERSION) {
      fail(`Файл создан более новой версией приложения (v${version}). Обновите приложение.`);
    }

    if (!Array.isArray(input.categories)) {
      fail('Отсутствует список категорий');
    }
    if (!Array.isArray(input.sessions)) {
      fail('Отсутствует история сессий');
    }
    if (input.sessions.length > MAX_SESSIONS) {
      fail('Слишком много сессий в файле');
    }

    const categories = input.categories.map(parseCategory);
    const categoryIds = new Set(categories.map((category) => category.id));
    if (categoryIds.size !== categories.length) {
      fail('В файле повторяются идентификаторы категорий');
    }

    const sessions = input.sessions.map((value, index) =>
      parseSession(value, index, categoryIds)
    );
    const sessionIds = new Set(sessions.map((session) => session.id));
    if (sessionIds.size !== sessions.length) {
      fail('В файле повторяются идентификаторы сессий');
    }

    return {
      ok: true,
      document: {
        format: BACKUP_FORMAT,
        version,
        exportedAt:
          typeof input.exportedAt === 'string' ? input.exportedAt : new Date().toISOString(),
        categories,
        sessions,
        settings: parseSettings(input.settings),
        quizzes: parseQuizzes(input.quizzes),
      },
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Файл повреждён или имеет неверный формат',
    };
  }
}