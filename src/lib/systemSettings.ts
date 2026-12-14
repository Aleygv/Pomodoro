import * as Linking from 'expo-linking';
import { Platform } from 'react-native';

/**
 * Opens the system screens a timer app needs. Everything here is best-effort:
 * vendors rename or hide these screens, so failures are swallowed and the UI
 * keeps working with a text hint instead.
 */

async function launchAndroid(action: string, data?: string): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return false;
  }
  try {
    const IntentLauncher = await import('expo-intent-launcher');
    await IntentLauncher.startActivityAsync(action, data ? { data } : undefined);
    return true;
  } catch {
    return false;
  }
}

/** Where the user can stop the system from killing the app in the background. */
export async function openBatteryOptimizationSettings(): Promise<boolean> {
  const opened = await launchAndroid('android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS');
  if (opened) {
    return true;
  }
  return launchAndroid('android.settings.BATTERY_SAVER_SETTINGS');
}

/** Exact-alarm access (Android 12+), required for on-the-dot interval alerts. */
export async function openExactAlarmSettings(): Promise<boolean> {
  return launchAndroid('android.settings.REQUEST_SCHEDULE_EXACT_ALARM');
}

/** Per-app notification settings, the reliable fallback on any Android version. */
export async function openAppNotificationSettings(packageName: string): Promise<boolean> {
  const opened = await launchAndroid(
    'android.settings.APP_NOTIFICATION_SETTINGS',
    `package:${packageName}`
  );
  if (opened) {
    return true;
  }
  try {
    await Linking.openSettings();
    return true;
  } catch {
    return false;
  }
}
