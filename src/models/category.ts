import { createId } from '@/lib/id';
import { isValidHexColor, normalizeHexColor } from '@/theme';

export const OVERLAY_OPACITY_MIN = 0.4;
export const OVERLAY_OPACITY_MAX = 0.9;
export const OVERLAY_OPACITY_DEFAULT = 0.65;

export const CATEGORY_LIMITS = {
  nameMaxLength: 40,
  workMinutes: { min: 15, max: 120 },
  shortBreakMinutes: { min: 3, max: 30 },
  longBreakMinutes: { min: 5, max: 60 },
  cyclesCount: { min: 1, max: 10 },
} as const;

/** Persisted category row. Durations are stored in seconds. */
export type Category = {
  id: string;
  name: string;
  colorHex: string;
  workDurationSec: number;
  shortBreakSec: number;
  longBreakSec: number | null;
  cyclesCount: number;
  backgroundImagePath: string | null;
  overlayOpacity: number;
  /**
   * Average brightness of the background photo, 0..1. `null` when there is no
   * photo or it could not be measured yet. Used to pick the text tone.
   */
  backgroundLuminance: number | null;
  createdAt: number;
  updatedAt: number;
  sortOrder: number;
};

/** Category shape used by forms: durations in minutes, `longBreakMin === null` means disabled. */
export type CategoryInput = {
  name: string;
  colorHex: string;
  workDurationMin: number;
  shortBreakMin: number;
  longBreakMin: number | null;
  cyclesCount: number;
  backgroundImagePath: string | null;
  overlayOpacity: number;
  backgroundLuminance: number | null;
};

export type CategoryInputErrors = Partial<Record<keyof CategoryInput, string>>;

export function clampOverlayOpacity(value: number): number {
  if (!Number.isFinite(value)) {
    return OVERLAY_OPACITY_DEFAULT;
  }
  return Math.min(OVERLAY_OPACITY_MAX, Math.max(OVERLAY_OPACITY_MIN, value));
}

export function emptyCategoryInput(): CategoryInput {
  return {
    name: '',
    colorHex: '#FF6B4A',
    workDurationMin: 25,
    shortBreakMin: 5,
    longBreakMin: 15,
    cyclesCount: 4,
    backgroundImagePath: null,
    overlayOpacity: OVERLAY_OPACITY_DEFAULT,
    backgroundLuminance: null,
  };
}

export function categoryToInput(category: Category): CategoryInput {
  return {
    name: category.name,
    colorHex: category.colorHex,
    workDurationMin: Math.round(category.workDurationSec / 60),
    shortBreakMin: Math.round(category.shortBreakSec / 60),
    longBreakMin: category.longBreakSec === null ? null : Math.round(category.longBreakSec / 60),
    cyclesCount: category.cyclesCount,
    backgroundImagePath: category.backgroundImagePath,
    overlayOpacity: category.overlayOpacity,
    backgroundLuminance: category.backgroundLuminance,
  };
}

export function inputToCategory(
  input: CategoryInput,
  options: { id?: string; sortOrder?: number; createdAt?: number; now?: number } = {}
): Category {
  const now = options.now ?? Date.now();
  return {
    id: options.id ?? createId(),
    name: input.name.trim(),
    colorHex: normalizeHexColor(input.colorHex),
    workDurationSec: Math.round(input.workDurationMin * 60),
    shortBreakSec: Math.round(input.shortBreakMin * 60),
    longBreakSec: input.longBreakMin === null ? null : Math.round(input.longBreakMin * 60),
    cyclesCount: input.cyclesCount,
    backgroundImagePath: input.backgroundImagePath,
    overlayOpacity: clampOverlayOpacity(input.overlayOpacity),
    backgroundLuminance:
      input.backgroundImagePath && input.backgroundLuminance !== null
        ? Math.min(1, Math.max(0, input.backgroundLuminance))
        : null,
    createdAt: options.createdAt ?? now,
    updatedAt: now,
    sortOrder: options.sortOrder ?? 0,
  };
}

export function validateCategoryInput(input: CategoryInput): CategoryInputErrors {
  const errors: CategoryInputErrors = {};
  const name = input.name.trim();

  if (name.length === 0) {
    errors.name = 'Введите название категории';
  } else if (name.length > CATEGORY_LIMITS.nameMaxLength) {
    errors.name = `Не длиннее ${CATEGORY_LIMITS.nameMaxLength} символов`;
  }

  if (!isValidHexColor(input.colorHex)) {
    errors.colorHex = 'Цвет должен быть в формате #RRGGBB';
  }

  const { workMinutes, shortBreakMinutes, longBreakMinutes, cyclesCount } = CATEGORY_LIMITS;

  if (
    !Number.isFinite(input.workDurationMin) ||
    input.workDurationMin < workMinutes.min ||
    input.workDurationMin > workMinutes.max
  ) {
    errors.workDurationMin = `От ${workMinutes.min} до ${workMinutes.max} мин`;
  }

  if (
    !Number.isFinite(input.shortBreakMin) ||
    input.shortBreakMin < shortBreakMinutes.min ||
    input.shortBreakMin > shortBreakMinutes.max
  ) {
    errors.shortBreakMin = `От ${shortBreakMinutes.min} до ${shortBreakMinutes.max} мин`;
  }

  if (
    input.longBreakMin !== null &&
    (!Number.isFinite(input.longBreakMin) ||
      input.longBreakMin < longBreakMinutes.min ||
      input.longBreakMin > longBreakMinutes.max)
  ) {
    errors.longBreakMin = `От ${longBreakMinutes.min} до ${longBreakMinutes.max} мин`;
  }

  if (
    !Number.isInteger(input.cyclesCount) ||
    input.cyclesCount < cyclesCount.min ||
    input.cyclesCount > cyclesCount.max
  ) {
    errors.cyclesCount = `От ${cyclesCount.min} до ${cyclesCount.max}`;
  }

  if (
    !Number.isFinite(input.overlayOpacity) ||
    input.overlayOpacity < OVERLAY_OPACITY_MIN ||
    input.overlayOpacity > OVERLAY_OPACITY_MAX
  ) {
    errors.overlayOpacity = `От ${Math.round(OVERLAY_OPACITY_MIN * 100)}% до ${Math.round(
      OVERLAY_OPACITY_MAX * 100
    )}%`;
  }

  return errors;
}

export function hasCategoryInputErrors(errors: CategoryInputErrors): boolean {
  return Object.keys(errors).length > 0;
}

/** `Программирование · 50/10 мин · 4 цикла` */
export function describeCategory(category: Category): string {
  const work = Math.round(category.workDurationSec / 60);
  const shortBreak = Math.round(category.shortBreakSec / 60);
  const cycles = category.cyclesCount;
  return `${work}/${shortBreak} мин · ${cycles} ${cycles === 1 ? 'цикл' : 'цикла'}`;
}

export function longBreakMinutes(category: Category): number | null {
  return category.longBreakSec === null ? null : Math.round(category.longBreakSec / 60);
}
