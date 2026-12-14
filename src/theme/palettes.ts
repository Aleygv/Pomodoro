import { Platform } from 'react-native';

export type ThemeId = 'oled' | 'cyberpunk';

/**
 * Semantic colour + shape tokens. Every component reads these through
 * `useTheme()`, so switching the theme repaints the whole app.
 *
 * Shape lives here too (chamfer, radii, timer font, HUD flag) because a theme is
 * not only a palette: Cyberpunk needs angular corners and a mono clock, while
 * OLED wants soft cards and a light, airy timer.
 */
export type Palette = {
  id: ThemeId;
  label: string;

  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceSunken: string;

  hairline: string;
  hairlineStrong: string;

  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  textInverse: string;

  accent: string;
  accentSecondary: string;
  danger: string;
  warning: string;
  success: string;

  scrim: string;
  tabBar: string;

  /** Colour used for the neon glow around the ring and primary button. */
  glow: string;
  glowOpacity: number;

  /** Corner cut size in px for buttons and cards. 0 keeps rounded corners. */
  chamfer: number;
  cardRadius: number;
  buttonRadius: number;

  /** Font family and weight for the big countdown. */
  timerFont: string | undefined;
  timerWeight: '200' | '400' | '600' | '700';
  timerLetterSpacing: number;

  /** Draw HUD brackets, ticks and labels on the timer screen. */
  hud: boolean;
  /** Uppercase, wide-tracked micro labels (SYS.POMODORO, TIMER_01). */
  monoLabelFont: string | undefined;
};

const MONO = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

export const oledPalette: Palette = {
  id: 'oled',
  label: 'True OLED',

  background: '#000000',
  surface: '#0B0B0C',
  surfaceElevated: '#141416',
  surfaceSunken: '#050506',

  hairline: 'rgba(255, 255, 255, 0.08)',
  hairlineStrong: 'rgba(255, 255, 255, 0.18)',

  textPrimary: '#F5F5F7',
  textSecondary: '#9B9BA3',
  textTertiary: '#5E5E66',
  textInverse: '#08080A',

  accent: '#FF6B4A',
  accentSecondary: '#38BDF8',
  danger: '#FF453A',
  warning: '#FFB020',
  success: '#32D74B',

  scrim: 'rgba(0, 0, 0, 0.65)',
  tabBar: 'rgba(6, 6, 7, 0.94)',

  glow: '#FF6B4A',
  glowOpacity: 0,

  chamfer: 0,
  cardRadius: 16,
  buttonRadius: 12,

  timerFont: undefined,
  timerWeight: '200',
  timerLetterSpacing: -2,

  hud: false,
  monoLabelFont: MONO,
};

/**
 * Night City: deep teal glass, neon yellow primary, cyan secondary.
 * Values are tuned for readability on OLED — nothing is pure #FFFFFF, so the
 * glow reads as light rather than as flat white.
 */
export const cyberpunkPalette: Palette = {
  id: 'cyberpunk',
  label: 'Cyberpunk 2077',

  background: '#04121A',
  surface: '#0A1E28',
  surfaceElevated: '#102C38',
  surfaceSunken: '#030C12',

  hairline: 'rgba(0, 240, 255, 0.16)',
  hairlineStrong: 'rgba(0, 240, 255, 0.36)',

  textPrimary: '#EAFBFF',
  textSecondary: '#8FB6C2',
  textTertiary: '#5A7C88',
  textInverse: '#04121A',

  accent: '#FCEE0A',
  accentSecondary: '#00F0FF',
  danger: '#FF2A6D',
  warning: '#FFB020',
  success: '#00FFA3',

  scrim: 'rgba(2, 10, 14, 0.72)',
  tabBar: 'rgba(5, 18, 24, 0.96)',

  glow: '#FCEE0A',
  glowOpacity: 0.55,

  chamfer: 14,
  cardRadius: 4,
  buttonRadius: 4,

  timerFont: MONO,
  timerWeight: '700',
  timerLetterSpacing: 1,

  hud: true,
  monoLabelFont: MONO,
};

export const palettes: Record<ThemeId, Palette> = {
  oled: oledPalette,
  cyberpunk: cyberpunkPalette,
};

export const THEME_IDS: readonly ThemeId[] = ['oled', 'cyberpunk'];
