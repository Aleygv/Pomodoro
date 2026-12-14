import { getLastNotificationResponse, addNotificationResponseReceivedListener } from 'expo-notifications';
import { useEffect } from 'react';

import { TIMER_ACTION, type TimerAction } from '@/lib/notificationChannels';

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
 */
export function useNotificationActions(handlers: {
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
}) {
  const { onPause, onResume, onStop } = handlers;

  useEffect(() => {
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
    const last = getLastNotificationResponse();
    if (last) {
      apply(last.actionIdentifier);
    }

    const subscription = addNotificationResponseReceivedListener((response) => {
      apply(response.actionIdentifier);
    });

    return () => {
      subscription.remove();
    };
  }, [onPause, onResume, onStop]);
}
