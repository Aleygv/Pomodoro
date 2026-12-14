import { AndroidImportance, AndroidNotificationVisibility } from 'expo-notifications';
import { Platform } from 'react-native';

/**
 * Every notification this app owns carries `kind` in its payload so that we can
 * find and clean up our own entries without touching anything else.
 */
export const NOTIFICATION_KIND = {
  intervalEnd: 'interval-end',
  running: 'timer-running',
} as const;

export const TIMER_ACTION = {
  pause: 'timer-pause',
  resume: 'timer-resume',
  stop: 'timer-stop',
} as const;

export type TimerAction = (typeof TIMER_ACTION)[keyof typeof TIMER_ACTION];

export const TIMER_CATEGORY_ID = 'timer-controls';

/**
 * Android notification channels are immutable: once created, only the name and
 * description can be updated. Every change to sound, importance or lock-screen
 * visibility therefore needs a new id — hence the version suffix.
 */
export const TIMER_CHANNEL_ID = 'interval-timer-v2';

/** Channels used by earlier builds, deleted on setup so they stop cluttering settings. */
export const LEGACY_TIMER_CHANNEL_IDS = ['interval-timer'] as const;

export function isNotificationsSupported(): boolean {
  return Platform.OS === 'android' || Platform.OS === 'ios';
}

/**
 * Note: `sound` is deliberately absent. In expo-notifications a string is treated
 * as a filename in `res/raw`, so `'default'` produced a "custom sound not found"
 * error. Omitting the key means "use the system notification sound".
 */
export const androidChannelDefaults = {
  name: 'Интервалы таймера',
  description: 'Идёт отсчёт, окончание фокуса и перерывов',
  importance: AndroidImportance.HIGH,
  lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
  vibrationPattern: [0, 220, 120, 220],
  lightColor: '#FF6B4A',
  enableVibrate: true,
  bypassDnd: false,
  showBadge: false,
};
