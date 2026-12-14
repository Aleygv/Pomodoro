import type { Category } from '@/models/category';

export type TimerPhase = 'focus' | 'short_break' | 'long_break';
export type TimerStatus = 'idle' | 'running' | 'paused';

/**
 * Timer state is always derived from absolute timestamps, never from a
 * decrementing counter. `targetEndTime` is the source of truth while running,
 * `remainingMs` is only meaningful while paused or idle. This keeps the timer
 * exact when the app is backgrounded or the screen is locked.
 */
export type TimerState = {
  categoryId: string;
  phase: TimerPhase;
  status: TimerStatus;
  /** Number of finished focus intervals in the current series. */
  completedInSeries: number;
  plannedDurationMs: number;
  /** Absolute epoch ms when the current run segment ends; only while running. */
  targetEndTime: number | null;
  /** Frozen remaining time, used while paused or idle. */
  remainingMs: number;
  /** When the current phase was first started; used for the session record. */
  phaseStartedAt: number | null;
};

export const PHASE_LABELS: Record<TimerPhase, string> = {
  focus: 'Фокус',
  short_break: 'Короткий перерыв',
  long_break: 'Длинный перерыв',
};

export function isBreakPhase(phase: TimerPhase): boolean {
  return phase === 'short_break' || phase === 'long_break';
}

/** Duration of a phase in ms for the given category. */
export function durationForPhase(category: Category, phase: TimerPhase): number {
  switch (phase) {
    case 'short_break':
      return category.shortBreakSec * 1000;
    case 'long_break':
      return (category.longBreakSec ?? category.shortBreakSec) * 1000;
    case 'focus':
    default:
      return category.workDurationSec * 1000;
  }
}

/** Fresh, not started timer for a category. */
export function createIdleTimer(category: Category): TimerState {
  return {
    categoryId: category.id,
    phase: 'focus',
    status: 'idle',
    completedInSeries: 0,
    plannedDurationMs: durationForPhase(category, 'focus'),
    targetEndTime: null,
    remainingMs: durationForPhase(category, 'focus'),
    phaseStartedAt: null,
  };
}

/** Switches the category, keeping the series only if the timer is untouched. */
export function switchCategory(state: TimerState, category: Category): TimerState {
  if (state.categoryId === category.id) {
    return state;
  }
  const phase = state.phase;
  const duration = durationForPhase(category, phase);
  return {
    ...state,
    categoryId: category.id,
    plannedDurationMs: duration,
    remainingMs: state.status === 'idle' ? duration : state.remainingMs,
  };
}

/** Starts or resumes: fixes `targetEndTime` from the frozen remaining time. */
export function startTimer(state: TimerState, now: number): TimerState {
  if (state.status === 'running') {
    return state;
  }
  const remaining = Math.max(0, state.remainingMs);
  return {
    ...state,
    status: 'running',
    targetEndTime: now + remaining,
    phaseStartedAt: state.phaseStartedAt ?? now,
  };
}

/** Freezes the remaining time at the moment of the pause. */
export function pauseTimer(state: TimerState, now: number): TimerState {
  if (state.status !== 'running' || state.targetEndTime === null) {
    return state;
  }
  return {
    ...state,
    status: 'paused',
    remainingMs: Math.max(0, state.targetEndTime - now),
    targetEndTime: null,
  };
}

export function remainingMsAt(state: TimerState, now: number): number {
  if (state.status === 'running' && state.targetEndTime !== null) {
    return Math.max(0, state.targetEndTime - now);
  }
  return Math.max(0, state.remainingMs);
}

/** Time actually spent in the current phase, pauses excluded. */
export function elapsedMsAt(state: TimerState, now: number): number {
  return Math.max(0, state.plannedDurationMs - remainingMsAt(state, now));
}

/** 0..1 progress of the current phase. */
export function progressAt(state: TimerState, now: number): number {
  if (state.plannedDurationMs <= 0) {
    return 1;
  }
  const ratio = 1 - remainingMsAt(state, now) / state.plannedDurationMs;
  return Math.min(1, Math.max(0, ratio));
}

export function isExpired(state: TimerState, now: number): boolean {
  return state.status === 'running' && state.targetEndTime !== null && now >= state.targetEndTime;
}

/** 1-based pomodoro number shown as `Помидор 2 из 4`. */
export function currentPomodoroNumber(state: TimerState, category: Category): number {
  return Math.min(state.completedInSeries + 1, Math.max(1, category.cyclesCount));
}

function idleForPhase(
  state: TimerState,
  category: Category,
  phase: TimerPhase,
  completedInSeries: number
): TimerState {
  const duration = durationForPhase(category, phase);
  return {
    ...state,
    phase,
    status: 'idle',
    completedInSeries,
    plannedDurationMs: duration,
    remainingMs: duration,
    targetEndTime: null,
    phaseStartedAt: null,
  };
}

/**
 * Next phase after a phase finished or was skipped.
 * - focus -> short break, or long break on the last pomodoro of the series
 * - long break -> new series (counter reset)
 * - short break -> next focus in the same series
 */
export function advancePhase(state: TimerState, category: Category): TimerState {
  if (state.phase === 'focus') {
    const completed = state.completedInSeries + 1;
    if (completed >= category.cyclesCount) {
      if (category.longBreakSec && category.longBreakSec > 0) {
        return idleForPhase(state, category, 'long_break', completed);
      }
      return idleForPhase(state, category, 'focus', 0);
    }
    return idleForPhase(state, category, 'short_break', completed);
  }

  if (state.phase === 'long_break') {
    return idleForPhase(state, category, 'focus', 0);
  }

  return idleForPhase(state, category, 'focus', state.completedInSeries);
}

/**
 * Early finish: returns to the beginning of the *same* pomodoro, the series
 * counter does not burn (spec: the current step is prepared for a new run).
 */
export function resetCurrentPhase(state: TimerState, category: Category): TimerState {
  return idleForPhase(state, category, state.phase, state.completedInSeries);
}

/**
 * Share of the planned interval that must be worked before a session is worth
 * recording at all. Without it, five minutes of a fifty-minute pomodoro would
 * land in the statistics and the calendar.
 */
export const PARTIAL_RECORD_RATIO = 0.5;

/**
 * Share of the planned interval at which an early finish still counts as a
 * completed pomodoro in the series. 48 of 50 minutes is a full pomodoro for
 * every practical purpose; 25 of 50 is not.
 */
export const POMODORO_COMPLETE_RATIO = 0.85;

/**
 * Minimum seconds to record a session: the user's absolute floor (spec: 120 s)
 * or half the interval, whichever is larger.
 */
export function minimumRecordableSec(
  plannedDurationSec: number,
  absoluteMinimumSec: number
): number {
  return Math.max(Math.round(absoluteMinimumSec), Math.round(plannedDurationSec * PARTIAL_RECORD_RATIO));
}

/** Whether an early finish is close enough to count the pomodoro in the series. */
export function countsAsPomodoro(elapsedSec: number, plannedDurationSec: number): boolean {
  if (plannedDurationSec <= 0) {
    return false;
  }
  return elapsedSec >= plannedDurationSec * POMODORO_COMPLETE_RATIO;
}

/**
 * Finishing a focus interval early.
 *
 * - `countPomodoro` false: back to the start of the same pomodoro, the series
 *   counter stays where it was.
 * - `countPomodoro` true: the pomodoro counts, so the timer moves on exactly as
 *   after a natural completion (short break, or long break on the last one).
 */
export function finishFocusEarly(
  state: TimerState,
  category: Category,
  countPomodoro: boolean
): TimerState {
  if (state.phase !== 'focus' || !countPomodoro) {
    return resetCurrentPhase(state, category);
  }
  return advancePhase(state, category);
}

/** Skipping a break returns straight to focus. */
export function skipBreak(state: TimerState, category: Category): TimerState {
  return idleForPhase(state, category, 'focus', state.completedInSeries);
}

/**
 * Starts a brand-new series from the first pomodoro.
 *
 * Unlike skipping a single pomodoro, this is honest: the counter goes back to
 * zero, so nothing is gained. Useful after a long interruption (lunch, a
 * meeting) when the remaining pomodoros of the old series no longer make sense.
 */
export function resetSeries(state: TimerState, category: Category): TimerState {
  return idleForPhase(state, category, 'focus', 0);
}

/** Guards against a category being deleted while its timer was persisted. */
export function isTimerCompatible(state: TimerState, category: Category | null): boolean {
  return !!category && state.categoryId === category.id;
}
