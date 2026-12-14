import { createId } from '@/lib/id';
import { toDateKey } from '@/lib/date';

export type GoalStatus = 'active' | 'completed';

/** A goal is "spend N hours on category X before date D". */
export type Goal = {
  id: string;
  title: string;
  /** Null when the category was deleted; the snapshot below keeps history. */
  categoryId: string | null;
  categoryName: string;
  categoryColorHex: string;
  targetSec: number;
  /** `YYYY-MM-DD`, local time. */
  deadlineKey: string;
  createdAt: number;
  completedAt: number | null;
  status: GoalStatus;
};

export type GoalWithProgress = Goal & {
  /** Focus seconds recorded in the category since the goal was created. */
  progressSec: number;
  /** 0..1, may exceed 1 only through rounding; clamped for display. */
  ratio: number;
  remainingSec: number;
  /** Whole days until the deadline, negative when overdue. */
  daysLeft: number;
  /** Average focus seconds per day since the goal was created. */
  dailyPaceSec: number;
  /** Projected completion date (epoch ms) at the current pace, if any. */
  projectedFinishAt: number | null;
  /** True when the projection lands after the deadline. */
  behindSchedule: boolean;
};

export const GOAL_LIMITS = {
  titleMaxLength: 60,
  targetHours: { min: 1, max: 1000 },
  /** Deadline may be up to 10 years ahead. */
  maxDaysAhead: 3650,
} as const;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export type GoalInput = {
  title: string;
  categoryId: string | null;
  targetHours: number;
  deadlineKey: string;
};

export type GoalInputErrors = Partial<Record<keyof GoalInput, string>>;

export function defaultDeadlineKey(now: Date = new Date()): string {
  const deadline = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 30);
  return toDateKey(deadline);
}

export function validateGoalInput(input: GoalInput, now: Date = new Date()): GoalInputErrors {
  const errors: GoalInputErrors = {};
  const title = input.title.trim();

  if (title.length === 0) {
    errors.title = 'Введите название цели';
  } else if (title.length > GOAL_LIMITS.titleMaxLength) {
    errors.title = `Не длиннее ${GOAL_LIMITS.titleMaxLength} символов`;
  }

  if (!input.categoryId) {
    errors.categoryId = 'Выберите категорию';
  }

  if (
    !Number.isFinite(input.targetHours) ||
    input.targetHours < GOAL_LIMITS.targetHours.min ||
    input.targetHours > GOAL_LIMITS.targetHours.max
  ) {
    errors.targetHours = `От ${GOAL_LIMITS.targetHours.min} до ${GOAL_LIMITS.targetHours.max} ч`;
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.deadlineKey)) {
    errors.deadlineKey = 'Укажите дату';
  } else {
    const deadline = parseDateKey(input.deadlineKey);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const days = Math.round((deadline.getTime() - today.getTime()) / MS_PER_DAY);
    if (days < 1) {
      errors.deadlineKey = 'Дата должна быть в будущем';
    } else if (days > GOAL_LIMITS.maxDaysAhead) {
      errors.deadlineKey = 'Слишком далёкая дата';
    }
  }

  return errors;
}

export function hasGoalInputErrors(errors: GoalInputErrors): boolean {
  return Object.keys(errors).length > 0;
}

function parseDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

export function createGoal(
  input: GoalInput,
  category: { id: string; name: string; colorHex: string },
  options: { id?: string; now?: number } = {}
): Goal {
  const now = options.now ?? Date.now();
  return {
    id: options.id ?? createId(),
    title: input.title.trim(),
    categoryId: category.id,
    categoryName: category.name,
    categoryColorHex: category.colorHex,
    targetSec: Math.round(input.targetHours * 3600),
    deadlineKey: input.deadlineKey,
    createdAt: now,
    completedAt: null,
    status: 'active',
  };
}

/**
 * Adds derived fields. Pace is measured from the goal start, so a goal created
 * today does not look "behind schedule" just because nothing has been done yet.
 */
export function withProgress(goal: Goal, progressSec: number, now: number = Date.now()): GoalWithProgress {
  const safeProgress = Math.max(0, progressSec);
  const ratio = goal.targetSec > 0 ? Math.min(1, safeProgress / goal.targetSec) : 0;
  const remainingSec = Math.max(0, goal.targetSec - safeProgress);

  const today = new Date(now);
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const deadlineStart = parseDateKey(goal.deadlineKey).getTime();
  const daysLeft = Math.round((deadlineStart - todayStart) / MS_PER_DAY);

  const elapsedDays = Math.max(1, (now - goal.createdAt) / MS_PER_DAY);
  const dailyPaceSec = safeProgress / elapsedDays;

  let projectedFinishAt: number | null = null;
  let behindSchedule = false;

  if (remainingSec === 0) {
    projectedFinishAt = now;
  } else if (dailyPaceSec > 0) {
    const daysNeeded = remainingSec / dailyPaceSec;
    projectedFinishAt = now + daysNeeded * MS_PER_DAY;
    behindSchedule = projectedFinishAt > deadlineStart + MS_PER_DAY;
  }

  return {
    ...goal,
    progressSec: safeProgress,
    ratio,
    remainingSec,
    daysLeft,
    dailyPaceSec,
    projectedFinishAt,
    behindSchedule,
  };
}

export function isGoalReached(goal: Pick<GoalWithProgress, 'progressSec' | 'targetSec'>): boolean {
  return goal.progressSec >= goal.targetSec;
}
