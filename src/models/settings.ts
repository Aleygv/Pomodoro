import type { ThemeId } from '@/theme/palettes';

/** Interval shorter than this is never written to statistics (spec: 120 s). */
export const PARTIAL_THRESHOLD_SEC = 120;

export type AppSettings = {
  /** Play a sound when an interval finishes. */
  soundEnabled: boolean;
  /** Vibrate when an interval finishes and on button presses. */
  hapticsEnabled: boolean;
  /** Minimal worked time before an early "finish" can be recorded. */
  partialThresholdSec: number;
  /** Category preselected on the timer screen. */
  lastSelectedCategoryId: string | null;
  /** Set once the first-run explanation and permission steps were shown. */
  onboardingCompleted: boolean;
  /** Active colour theme. Cyberpunk only becomes selectable after the quiz. */
  themeId: ThemeId;
  /** Easter egg: unlocks the Cyberpunk theme picker. */
  cyberThemeUnlocked: boolean;
};

export const DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
  hapticsEnabled: true,
  partialThresholdSec: PARTIAL_THRESHOLD_SEC,
  lastSelectedCategoryId: null,
  onboardingCompleted: false,
  themeId: 'oled',
  cyberThemeUnlocked: false,
};
