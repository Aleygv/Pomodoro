import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { AppState } from 'react-native';

import { insertSession } from '@/db/repositories/sessions';
import { loadTimerState, saveTimerState } from '@/db/repositories/timerState';
import { successFeedback } from '@/lib/feedback';
import {
  cancelScheduled,
  dismissRunningNotification,
  ensureNotificationsReady,
  scheduleIntervalEnd,
  showRunningNotification,
} from '@/lib/notifications';
import { registerTimerActionTask } from '@/lib/timerNotificationTask';
import { useNotificationActions } from '@/hooks/useNotificationActions';
import { formatTimeOfDay } from '@/lib/time';
import { createSession } from '@/models/session';
import type { Category } from '@/models/category';
import { useTheme } from '@/theme/ThemeProvider';
import {
  advancePhase,
  countsAsPomodoro,
  createIdleTimer,
  currentPomodoroNumber,
  elapsedMsAt,
  finishFocusEarly,
  isExpired,
  pauseTimer,
  progressAt,
  remainingMsAt,
  resetSeries as resetSeriesState,
  skipBreak as skipBreakState,
  startTimer,
  switchCategory,
  PHASE_LABELS,
  type TimerPhase,
  type TimerState,
} from '@/models/timer';
import { useCategories } from '@/store/categories';
import { useSettings } from '@/store/settings';
import { useToast } from '@/store/toast';

type TimerContextValue = {
  state: TimerState | null;
  category: Category | null;
  ready: boolean;
  phase: TimerPhase | null;
  isRunning: boolean;
  isPaused: boolean;
  /** Running or paused: the category must not change. */
  isActive: boolean;
  remainingMs: number;
  elapsedMs: number;
  elapsedSec: number;
  progress: number;
  pomodoroNumber: number;
  pomodoroTotal: number;
  start: () => void;
  pause: () => void;
  selectCategory: (categoryId: string) => void;
  /** Early finish. `record` stores a `partial` session when true. */
  finish: (record: boolean) => Promise<void>;
  skipBreak: () => void;
  /** Drops the current timer and returns to a fresh pomodoro. */
  reset: () => void;
  /** Restarts the series from the first pomodoro. */
  resetSeries: () => void;
};

const TimerContext = createContext<TimerContextValue | null>(null);

const TICK_MS = 250;

export function TimerProvider({ children }: PropsWithChildren) {
  const { categories, getCategory } = useCategories();
  const { settings, update: updateSettings } = useSettings();
  const { showToast } = useToast();

  const chime = useAudioPlayer(require('../../assets/sounds/chime.wav'));
  // One resident player per theme sound. They are tiny, and keeping them all
  // loaded means switching themes never has to load audio on the finish path.
  const cyberChime = useAudioPlayer(require('../../assets/sounds/chime-cyber.wav'));
  const eldenChime = useAudioPlayer(require('../../assets/sounds/chime-elden.wav'));
  const theme = useTheme();

  const [state, setState] = useState<TimerState | null>(null);
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const stateRef = useRef<TimerState | null>(null);
  const categoryRef = useRef<Category | null>(null);
  const settingsRef = useRef(settings);
  const notificationIdRef = useRef<string | null>(null);
  const completionLockRef = useRef(false);

  const resolveCategory = useCallback(
    (categoryId: string | null | undefined): Category | null =>
      categoryId ? getCategory(categoryId) : null,
    [getCategory]
  );

  /**
   * If the stored timer points at a category that no longer exists (deleted in
   * settings or replaced by an import), fall back to a fresh timer instead of
   * showing a dead screen.
   */
  const resolvedState = useMemo<TimerState | null>(() => {
    if (!state) {
      return null;
    }
    if (resolveCategory(state.categoryId)) {
      return state;
    }
    const fallback = resolveCategory(settings.lastSelectedCategoryId) ?? categories[0] ?? null;
    return fallback ? createIdleTimer(fallback) : null;
  }, [categories, resolveCategory, settings.lastSelectedCategoryId, state]);

  useEffect(() => {
    stateRef.current = resolvedState;
  }, [resolvedState]);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    void registerTimerActionTask();
  }, []);

  const playChime = useCallback(() => {
    try {
      const player =
        theme.completionSound === 'digital'
          ? cyberChime
          : theme.completionSound === 'bell'
            ? eldenChime
            : chime;
      void player.seekTo(0).then(() => player.play());
    } catch {
      // Audio is a nice-to-have; never break the timer because of it.
    }
  }, [chime, cyberChime, eldenChime, theme.completionSound]);

  const persist = useCallback((next: TimerState | null) => {
    void saveTimerState(next).catch(() => {});
  }, []);

  /** Lock-screen card: static "until HH:MM" text stays correct without ticking. */
  const publishRunningNotification = useCallback(
    async (next: TimerState, category: Category, paused: boolean) => {
      await showRunningNotification({
        title: `${category.name} · ${PHASE_LABELS[next.phase]}`,
        body: paused
          ? 'На паузе'
          : next.targetEndTime
            ? `До ${formatTimeOfDay(next.targetEndTime)}`
            : 'Идёт отсчёт',
        endsAt: next.targetEndTime,
        paused,
      });
    },
    []
  );

  const scheduleNotification = useCallback(
    async (next: TimerState, category: Category) => {
      await cancelScheduled(notificationIdRef.current);
      notificationIdRef.current = null;

      if (next.status !== 'running' || next.targetEndTime === null) {
        return;
      }

      const granted = await ensureNotificationsReady();
      if (!granted) {
        return;
      }

      notificationIdRef.current = await scheduleIntervalEnd({
        title: next.phase === 'focus' ? 'Фокус завершён' : 'Перерыв закончился',
        body:
          next.phase === 'focus'
            ? `${category.name} · ${Math.round(next.plannedDurationMs / 60000)} мин`
            : `${category.name} · можно возвращаться к работе`,
        fireAt: next.targetEndTime,
      });

      await publishRunningNotification(next, category, false);
    },
    [publishRunningNotification]
  );

  /** Handles the natural end of an interval exactly once. */
  const completeInterval = useCallback(
    async (finished: TimerState) => {
      if (completionLockRef.current) {
        return;
      }
      if (stateRef.current?.targetEndTime !== finished.targetEndTime) {
        return;
      }

      const category = resolveCategory(finished.categoryId);
      if (!category) {
        setState(null);
        return;
      }

      completionLockRef.current = true;
      try {
        const endedAt = finished.targetEndTime ?? Date.now();
        const next = advancePhase(finished, category);

        // Update state first so the tick loop cannot complete this interval twice.
        setState(next);
        setNow(Date.now());
        persist(next);

        void cancelScheduled(notificationIdRef.current);
        notificationIdRef.current = null;
        void dismissRunningNotification();

        if (finished.phase === 'focus') {
          const startedAt = finished.phaseStartedAt ?? endedAt - finished.plannedDurationMs;
          await insertSession(
            createSession({
              categoryId: finished.categoryId,
              startedAt,
              endedAt,
              actualDurationSec: Math.round(finished.plannedDurationMs / 1000),
              plannedDurationSec: Math.round(finished.plannedDurationMs / 1000),
              status: 'completed',
              phase: 'focus',
            })
          );
        }

        if (settingsRef.current.soundEnabled) {
          playChime();
        }
        successFeedback(settingsRef.current.hapticsEnabled);

        showToast(
          finished.phase === 'focus'
            ? 'Помидор завершён. Время записано.'
            : 'Перерыв закончился. Пора вернуться к фокусу.'
        );
      } finally {
        completionLockRef.current = false;
      }
    },
    [persist, playChime, resolveCategory, showToast]
  );

  // Restore the persisted timer once categories and settings are available.
  useEffect(() => {
    if (ready || categories.length === 0) {
      return;
    }

    let cancelled = false;

    void (async () => {
      const stored = await loadTimerState().catch(() => null);
      if (cancelled) return;

      const preferredId = settings.lastSelectedCategoryId;
      const fallback = resolveCategory(preferredId) ?? categories[0] ?? null;

      if (stored) {
        const storedCategory = resolveCategory(stored.categoryId);
        if (storedCategory) {
          setState(stored);
          setNow(Date.now());
          setReady(true);
          return;
        }
      }

      if (fallback) {
        setState(createIdleTimer(fallback));
      }
      setReady(true);
    })();

    return () => {
      cancelled = true;
    };
  }, [categories, ready, resolveCategory, settings.lastSelectedCategoryId]);

  useEffect(() => {
    categoryRef.current = resolvedState ? resolveCategory(resolvedState.categoryId) : null;
  }, [resolvedState, resolveCategory]);

  /** Adopts changes made by the headless notification task. */
  const syncFromStorage = useCallback(async () => {
    const stored = await loadTimerState().catch(() => null);
    const current = stateRef.current;

    if (!stored) {
      if (current) {
        const category = resolveCategory(current.categoryId);
        setState(category ? createIdleTimer(category) : null);
        setNow(Date.now());
      }
      return;
    }

    const sameStatus = current?.status === stored.status;
    const sameTarget = current?.targetEndTime === stored.targetEndTime;
    const sameRemaining = Math.abs((current?.remainingMs ?? 0) - stored.remainingMs) < 1000;
    if (sameStatus && sameTarget && sameRemaining) {
      return;
    }

    setState(stored);
    setNow(Date.now());
  }, [resolveCategory]);

  // Single display clock: recomputes remaining time from absolute timestamps.
  useEffect(() => {
    const tick = () => {
      const current = stateRef.current;
      const time = Date.now();
      setNow(time);
      if (current && isExpired(current, time)) {
        void completeInterval(current);
      }
    };

    const interval = setInterval(tick, TICK_MS);
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') {
        tick();
        void syncFromStorage();
      }
    });

    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [completeInterval, syncFromStorage]);

  const start = useCallback(() => {
    const current = stateRef.current;
    const category = categoryRef.current;
    if (!current || !category || current.status === 'running') {
      return;
    }

    const next = startTimer(current, Date.now());
    setState(next);
    setNow(Date.now());
    persist(next);
    void scheduleNotification(next, category);

    // Ask for the notification permission on the first real start.
    void ensureNotificationsReady();
  }, [persist, scheduleNotification]);

  const pause = useCallback(() => {
    const current = stateRef.current;
    const category = categoryRef.current;
    if (!current || current.status !== 'running') {
      return;
    }
    const next = pauseTimer(current, Date.now());
    setState(next);
    setNow(Date.now());
    persist(next);
    void cancelScheduled(notificationIdRef.current);
    notificationIdRef.current = null;
    if (category) {
      void publishRunningNotification(next, category, true);
    }
  }, [persist, publishRunningNotification]);

  const selectCategory = useCallback(
    (categoryId: string) => {
      const current = stateRef.current;
      const category = resolveCategory(categoryId);
      if (!current || !category || current.status !== 'idle') {
        return;
      }
      const next = switchCategory(current, category);
      setState(next);
      setNow(Date.now());
      persist(next);
      void updateSettings({ lastSelectedCategoryId: categoryId });
    },
    [persist, resolveCategory, updateSettings]
  );

  const skipBreak = useCallback(() => {
    const current = stateRef.current;
    const category = categoryRef.current;
    if (!current || !category || current.phase === 'focus') {
      return;
    }
    const next = skipBreakState(current, category);
    setState(next);
    setNow(Date.now());
    persist(next);
    void cancelScheduled(notificationIdRef.current);
    notificationIdRef.current = null;
    void dismissRunningNotification();
  }, [persist]);

  const finish = useCallback(
    async (record: boolean) => {
      const current = stateRef.current;
      const category = categoryRef.current;
      if (!current || !category) {
        return;
      }

      void cancelScheduled(notificationIdRef.current);
      notificationIdRef.current = null;
      void dismissRunningNotification();

      const time = Date.now();
      const elapsed = elapsedMsAt(current, time);
      const plannedSec = Math.round(current.plannedDurationMs / 1000);
      const elapsedSec = Math.round(elapsed / 1000);

      // An early finish close to the end still earns the pomodoro in the series.
      const countPomodoro = record && countsAsPomodoro(elapsedSec, plannedSec);

      if (current.phase === 'focus' && record) {
        const startedAt = current.phaseStartedAt ?? time - elapsed;

        await insertSession(
          createSession({
            categoryId: current.categoryId,
            startedAt,
            endedAt: time,
            actualDurationSec: elapsedSec,
            plannedDurationSec: plannedSec,
            status: 'partial',
            phase: 'focus',
          })
        );
      }

      const next = finishFocusEarly(current, category, countPomodoro);
      setState(next);
      setNow(Date.now());
      persist(next);
    },
    [persist]
  );

  const reset = useCallback(() => {
    const category = categoryRef.current;
    const next = category ? createIdleTimer(category) : null;
    setState(next);
    setNow(Date.now());
    persist(next);
    void cancelScheduled(notificationIdRef.current);
    notificationIdRef.current = null;
    void dismissRunningNotification();
  }, [persist]);

  const resetSeries = useCallback(() => {
    const current = stateRef.current;
    const category = categoryRef.current;
    if (!current || !category) {
      return;
    }
    const next = resetSeriesState(current, category);
    setState(next);
    setNow(Date.now());
    persist(next);
    void cancelScheduled(notificationIdRef.current);
    notificationIdRef.current = null;
    void dismissRunningNotification();
  }, [persist]);

  const category = resolvedState ? resolveCategory(resolvedState.categoryId) : null;

  // Lock-screen buttons: "Пауза" / "Стоп" arrive as notification responses.
  useNotificationActions({
    onPause: pause,
    onResume: start,
    onStop: reset,
  });

  const value = useMemo<TimerContextValue>(() => {
    const current = resolvedState;
    const remaining = current ? remainingMsAt(current, now) : 0;
    const elapsed = current ? elapsedMsAt(current, now) : 0;

    return {
      state: current,
      category,
      ready,
      phase: current?.phase ?? null,
      isRunning: current?.status === 'running',
      isPaused: current?.status === 'paused',
      isActive: current?.status === 'running' || current?.status === 'paused',
      remainingMs: remaining,
      elapsedMs: elapsed,
      elapsedSec: Math.round(elapsed / 1000),
      progress: current ? progressAt(current, now) : 0,
      pomodoroNumber: current && category ? currentPomodoroNumber(current, category) : 1,
      pomodoroTotal: category?.cyclesCount ?? 1,
      start,
      pause,
      selectCategory,
      finish,
      skipBreak,
      reset,
      resetSeries,
    };
  }, [
    category,
    finish,
    now,
    pause,
    ready,
    reset,
    resetSeries,
    resolvedState,
    selectCategory,
    skipBreak,
    start,
  ]);

  return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>;
}

export function useTimer(): TimerContextValue {
  const context = useContext(TimerContext);
  if (!context) {
    throw new Error('useTimer must be used inside <TimerProvider>');
  }
  return context;
}
