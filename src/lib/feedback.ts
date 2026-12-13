import * as Haptics from 'expo-haptics';

/**
 * Haptics are a nice-to-have: unsupported devices and web must never throw,
 * and the user can switch them off in the settings.
 */
function run(action: () => Promise<void>, enabled: boolean): void {
  if (!enabled) {
    return;
  }
  void action().catch(() => {});
}

export function selectionFeedback(enabled = true): void {
  run(() => Haptics.selectionAsync(), enabled);
}

export function tapFeedback(enabled = true): void {
  run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light), enabled);
}

export function successFeedback(enabled = true): void {
  run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success), enabled);
}

export function warningFeedback(enabled = true): void {
  run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning), enabled);
}
