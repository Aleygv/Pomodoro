import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';

import { getCategoryById } from '@/db/repositories/categories';
import { loadTimerState, saveTimerState } from '@/db/repositories/timerState';
import {
  TIMER_ACTION,
  type TimerAction,
} from '@/lib/notificationChannels';
import {
  cancelAllTimerNotifications,
  dismissRunningNotification,
  showRunningNotification,
} from '@/lib/notifications';
import { PHASE_LABELS, pauseTimer, resetCurrentPhase, startTimer } from '@/models/timer';
import { formatClock } from '@/lib/time';

export const TIMER_ACTION_TASK = 'TIMER-NOTIFICATION-ACTIONS';

function isTimerAction(value: unknown): value is TimerAction {
  return (
    value === TIMER_ACTION.pause ||
    value === TIMER_ACTION.resume ||
    value === TIMER_ACTION.stop
  );
}

/**
 * Handles the lock-screen buttons while the app is in the background or killed.
 * Runs in a headless JS context, so it talks to SQLite directly instead of the
 * React store. The UI re-reads the persisted state when it comes back to life.
 */
async function handleAction(action: TimerAction): Promise<void> {
  const state = await loadTimerState();
  if (!state) {
    await dismissRunningNotification();
    return;
  }

  if (action === TIMER_ACTION.stop) {
    const category = await getCategoryById(state.categoryId);
    const next = category ? resetCurrentPhase(state, category) : null;
    await saveTimerState(next);
    await dismissRunningNotification();
    await cancelAllTimerNotifications();
    return;
  }

  if (action === TIMER_ACTION.pause) {
    const next = pauseTimer(state, Date.now());
    await saveTimerState(next);
    await cancelAllTimerNotifications();
    await dismissRunningNotification();
    return;
  }

  // Resume.
  if (state.status === 'paused') {
    const next = startTimer(state, Date.now());
    await saveTimerState(next);

    const category = await getCategoryById(state.categoryId);
    if (next.targetEndTime) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: next.phase === 'focus' ? 'Фокус завершён' : 'Перерыв закончился',
          body: category?.name ?? 'Таймер',
          sound: 'default',
          data: { kind: 'interval-end', fireAt: next.targetEndTime },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(next.targetEndTime),
          channelId: 'interval-timer',
        },
      }).catch(() => undefined);

      await showRunningNotification({
        title: `${category?.name ?? 'Таймер'} · ${PHASE_LABELS[next.phase]}`,
        body: `Осталось ${formatClock((next.targetEndTime - Date.now()) / 1000)}`,
        endsAt: next.targetEndTime,
        paused: false,
      });
    }
  }
}

if (!TaskManager.isTaskDefined(TIMER_ACTION_TASK)) {
  TaskManager.defineTask<Notifications.NotificationTaskPayload>(TIMER_ACTION_TASK, async ({ data }) => {
    try {
      const actionIdentifier =
        data && typeof data === 'object' && 'actionIdentifier' in data
          ? (data as { actionIdentifier?: string }).actionIdentifier
          : undefined;

      if (isTimerAction(actionIdentifier)) {
        await handleAction(actionIdentifier);
      }
    } catch {
      // A headless failure must never crash the app; the UI stays authoritative.
    }
    return Notifications.BackgroundNotificationTaskResult.NoData;
  });
}

export async function registerTimerActionTask(): Promise<void> {
  try {
    const registered = await TaskManager.isTaskRegisteredAsync(TIMER_ACTION_TASK);
    if (!registered) {
      await Notifications.registerTaskAsync(TIMER_ACTION_TASK);
    }
  } catch {
    // Actions are an enhancement; ignore platforms that do not support them.
  }
}
