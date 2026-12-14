import { useEffect } from 'react';
import { Platform } from 'react-native';

import { TIMER_ACTION, isNotificationsSupported, type TimerAction } from '@/lib/notificationChannels';

function isTimerAction(value: string | undefined): value is TimerAction {
  return (
    value === TIMER_ACTION.pause ||
    value === TIMER_ACTION.resume ||
    value === TIMER_ACTION.stop
  );
}

/**
 * Applies the lock-screen / notification buttons ("Пауза", "Стоп").
 *
 * `expo-notifications` delivers an action by opening the app and emitting a
 * response event, so handling it here covers foreground, background and cold
 * start. The headless task in `timerNotificationTask` stays as a fallback for
 * builds where the background receiver is registered.
 *
 * On web the whole module is a no-op: `getLastNotificationResponse` throws
 * `UnavailabilityError` there instead of resolving to null.
 */
export function useNotificationActions(handlers: {
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
}) {
  const { onPause, onResume, onStop } = handlers;

  useEffect(() => {
    if (!isNotificationsSupported()) {
      return;
    }

    let cleanup: (() => void) | undefined;

    void (async () => {
      const Notifications = await import('expo-notifications');

      const apply = (actionIdentifier: string | undefined) => {
        if (!isTimerAction(actionIdentifier)) {
          return;
        }
        if (actionIdentifier === TIMER_ACTION.pause) {
          onPause();
        } else if (actionIdentifier === TIMER_ACTION.resume) {
          onResume();
        } else {
          onStop();
        }
      };

      // Cold start: the app may have been launched by the action itself.
      try {
        const last = Notifications.getLastNotificationResponse();
        if (last) {
          apply(last.actionIdentifier);
        }
      } catch {
        // Not available on this platform or in this build.
      }

      const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
        apply(response.actionIdentifier);
      });
      cleanup = () => subscription.remove();
    })();

    return () => {
      cleanup?.();
    };
  }, [onPause, onResume, onStop]);
}

/** Exported for tests and for callers that need the same guard. */
export const notificationsSupportedOnPlatform = Platform.OS !== 'web';
