import {
  AndroidImportance,
  AndroidNotificationVisibility,
  SchedulableTriggerInputTypes,
  cancelScheduledNotificationAsync,
  deleteNotificationChannelAsync,
  dismissNotificationAsync,
  getAllScheduledNotificationsAsync,
  getPermissionsAsync,
  getPresentedNotificationsAsync,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  setNotificationCategoryAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import { Platform } from 'react-native';

import {
  LEGACY_TIMER_CHANNEL_IDS,
  NOTIFICATION_KIND,
  TIMER_ACTION,
  TIMER_CATEGORY_ID,
  TIMER_CHANNEL_ID,
  androidChannelDefaults,
  isNotificationsSupported,
} from '@/lib/notificationChannels';

let setupPromise: Promise<boolean> | null = null;
let runningNotificationId: string | null = null;

/**
 * Foreground behaviour: a finished interval must be visible and audible even
 * while the app is open.
 */
if (isNotificationsSupported()) {
  setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function setup(): Promise<boolean> {
  if (!isNotificationsSupported()) {
    return false;
  }

  await setNotificationChannelAsync(TIMER_CHANNEL_ID, {
    ...androidChannelDefaults,
    importance: AndroidImportance.HIGH,
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
  });

  // Remove channels from older builds so they do not linger in system settings.
  await Promise.all(
    LEGACY_TIMER_CHANNEL_IDS.map((id) =>
      deleteNotificationChannelAsync(id).catch(() => undefined)
    )
  );

  // Lock-screen buttons: pause, resume and stop the running interval.
  await setNotificationCategoryAsync(TIMER_CATEGORY_ID, [
    { identifier: TIMER_ACTION.pause, buttonTitle: 'Пауза' },
    { identifier: TIMER_ACTION.stop, buttonTitle: 'Стоп' },
  ]);

  const current = await getPermissionsAsync();
  if (current.granted) {
    return true;
  }
  if (!current.canAskAgain) {
    return false;
  }
  const requested = await requestPermissionsAsync({
    ios: { allowAlert: true, allowBadge: false, allowSound: true },
  });
  return requested.granted;
}

/**
 * Creates channels/categories and asks for permission once. Safe to call from
 * anywhere: the result is memoized and failures resolve to `false`.
 */
export function ensureNotificationsReady(): Promise<boolean> {
  if (!setupPromise) {
    setupPromise = setup().catch(() => {
      setupPromise = null;
      return false;
    });
  }
  return setupPromise;
}

type ScheduleArgs = {
  title: string;
  body: string;
  /** Absolute epoch ms when the interval ends. */
  fireAt: number;
};

/** Schedules the "interval finished" alert at the exact end time. */
export async function scheduleIntervalEnd(args: ScheduleArgs): Promise<string | null> {
  if (!isNotificationsSupported()) {
    return null;
  }
  const fireDate = new Date(args.fireAt);
  if (fireDate.getTime() <= Date.now() + 500) {
    return null;
  }

  try {
    return await scheduleNotificationAsync({
      content: {
        title: args.title,
        body: args.body,
        // `true` means "play the system notification sound"; a string would be
        // treated as a filename in res/raw.
        sound: true,
        data: { kind: NOTIFICATION_KIND.intervalEnd, fireAt: args.fireAt },
      },
      trigger: {
        type: SchedulableTriggerInputTypes.DATE,
        date: fireDate,
        channelId: TIMER_CHANNEL_ID,
      },
    });
  } catch {
    return null;
  }
}

export async function cancelScheduled(identifier: string | null): Promise<void> {
  if (!identifier || !isNotificationsSupported()) {
    return;
  }
  try {
    await cancelScheduledNotificationAsync(identifier);
  } catch {
    // Already fired or cancelled — nothing to do.
  }
}

export async function cancelAllTimerNotifications(): Promise<void> {
  if (!isNotificationsSupported()) {
    return;
  }
  try {
    const scheduled = await getAllScheduledNotificationsAsync();
    await Promise.all(
      scheduled
        .filter((request) => request.content.data?.kind === NOTIFICATION_KIND.intervalEnd)
        .map((request) => cancelScheduledNotificationAsync(request.identifier))
    );
  } catch {
    // Best effort.
  }
}

type RunningNotificationArgs = {
  title: string;
  body: string;
  endsAt: number | null;
  paused: boolean;
};

/**
 * Ongoing (sticky on Android) notification shown while an interval is active.
 * It survives on the lock screen and offers pause/stop actions.
 */
export async function showRunningNotification(args: RunningNotificationArgs): Promise<void> {
  if (!isNotificationsSupported()) {
    return;
  }

  const granted = await ensureNotificationsReady();
  if (!granted) {
    return;
  }

  await dismissRunningNotification();

  try {
    runningNotificationId = await scheduleNotificationAsync({
      content: {
        title: args.title,
        body: args.body,
        sound: false,
        autoDismiss: false,
        sticky: Platform.OS === 'android',
        categoryIdentifier: TIMER_CATEGORY_ID,
        data: {
          kind: NOTIFICATION_KIND.running,
          endsAt: args.endsAt,
          paused: args.paused,
        },
      },
      // `channelId` on the trigger routes the immediate notification into our
      // own channel instead of Expo's "Miscellaneous" fallback.
      trigger: { channelId: TIMER_CHANNEL_ID },
    });
  } catch {
    runningNotificationId = null;
  }
}

export async function dismissRunningNotification(): Promise<void> {
  if (!isNotificationsSupported()) {
    return;
  }

  const identifiers = new Set<string>();
  if (runningNotificationId) {
    identifiers.add(runningNotificationId);
    runningNotificationId = null;
  }

  try {
    const presented = await getPresentedNotificationsAsync();
    for (const notification of presented) {
      if (notification.request.content.data?.kind === NOTIFICATION_KIND.running) {
        identifiers.add(notification.request.identifier);
      }
    }
  } catch {
    // Nothing presented or unsupported.
  }

  await Promise.all(
    [...identifiers].map((identifier) =>
      dismissNotificationAsync(identifier).catch(() => undefined)
    )
  );
}
