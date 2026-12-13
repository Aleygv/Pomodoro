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
export const TIMER_CHANNEL_ID = 'interval-timer';

export function isNotificationsSupported(): boolean {
  return Platform.OS === 'android' || Platform.OS === 'ios';
}

export const androidChannelDefaults = {
  name: 'Интервалы таймера',
  description: 'Идёт отсчёт, окончание фокуса и перерывов',
  importance: AndroidImportance.HIGH,
  lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
  vibrationPattern: [0, 220, 120, 220],
  lightColor: '#FF6B4A',
  sound: 'default' as const,
  enableVibrate: true,
  bypassDnd: false,
};
