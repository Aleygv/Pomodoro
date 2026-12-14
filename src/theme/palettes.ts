import { Platform } from 'react-native';

/**
 * Single source of truth for the theme union: the id list below, the `ThemeId`
 * type and the picker all derive from it. Adding a theme means adding its id
 * here and its palette object at the bottom of the file — nothing else.
 */
const THEME_ID_LIST = ['oled', 'cyberpunk', 'eldenring'] as const;

export type ThemeId = (typeof THEME_ID_LIST)[number];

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
  /** One-line explanation shown under the name in the theme picker. */
  description: string;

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
  /** Third highlight colour; Cyberpunk uses it for chips and micro labels. */
  accentTertiary: string;
  danger: string;
  warning: string;
  success: string;

  /**
   * Colour of the main action button (Старт / Пауза). `null` means "follow the
   * selected category", which is what the OLED theme does.
   */
  actionAccent: string | null;
  /** Active tab icon + label colour. */
  tabBarActive: string;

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
  timerFontSize: number;
  timerLineHeight: number;

  /**
   * Which completion sound the theme plays. `soft` is the gentle chime, `digital`
   * is the short Night City terminal blip.
   */
  completionSound: 'soft' | 'digital';

  /** Draw HUD brackets, ticks and labels on the timer screen. */
  hud: boolean;
  /** Uppercase, wide-tracked micro labels (SYS.POMODORO, TIMER_01). */
  monoLabelFont: string | undefined;
  /** Watermark block in the top-right corner of every screen. */
  watermark: { title: string; subtitle: string } | null;
  /**
   * Hidden from the theme picker until the easter-egg quiz is solved. The
   * unlock flag in settings is global, so every hidden theme opens at once.
   */
  hidden: boolean;
};

const MONO = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

export const oledPalette: Palette = {
  id: 'oled',
  label: 'True OLED',
  description: 'Чистый чёрный, минимум цвета',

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
  accentTertiary: '#FFB020',
  danger: '#FF453A',
  warning: '#FFB020',
  success: '#32D74B',

  actionAccent: null,
  tabBarActive: '#F5F5F7',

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
  timerFontSize: 62,
  timerLineHeight: 70,

  completionSound: 'soft',

  hud: false,
  monoLabelFont: MONO,
  watermark: null,
  hidden: false,
};

/**
 * Night City / Arasaka console: near-black teal glass, crimson primary arc,
 * cyan telemetry and amber chips. Every panel is chamfered and framed, so the
 * shape tokens matter as much as the colours here.
 */
export const cyberpunkPalette: Palette = {
  id: 'cyberpunk',
  label: 'Cyberpunk 2077',
  description: 'Night City, неон и HUD',

  background: '#050A0D',
  surface: '#0A1418',
  surfaceElevated: '#0E1E24',
  surfaceSunken: '#040A0D',

  hairline: 'rgba(0, 240, 255, 0.18)',
  hairlineStrong: 'rgba(0, 240, 255, 0.42)',

  textPrimary: '#EAFBFF',
  textSecondary: '#8FB6C2',
  textTertiary: '#54747F',
  textInverse: '#050A0D',

  accent: '#FF2A6D',
  accentSecondary: '#00F0FF',
  accentTertiary: '#FCEE0A',
  danger: '#FF2A6D',
  warning: '#FFB020',
  success: '#00FFA3',

  // The reference art pairs a crimson arc with an amber action button.
  actionAccent: '#FCEE0A',
  tabBarActive: '#FF2A6D',

  scrim: 'rgba(2, 8, 11, 0.78)',
  tabBar: 'rgba(4, 12, 16, 0.97)',

  glow: '#FF2A6D',
  glowOpacity: 0.6,

  chamfer: 14,
  cardRadius: 2,
  buttonRadius: 2,

  timerFont: MONO,
  timerWeight: '700',
  timerLetterSpacing: 2,
  timerFontSize: 58,
  timerLineHeight: 66,

  completionSound: 'digital',

  hud: true,
  monoLabelFont: MONO,
  watermark: {
    title: 'ARASAKA // CORP_TELEMETRY',
    subtitle: 'SYS.LOG // ARCHIVE_2026',
  },
  hidden: true,
};

const SERIF = Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' });

/**
 * Elden Ring: aged parchment and tarnished gold on near-black ash. Deliberately
 * the opposite of Cyberpunk — soft shapes, no HUD chrome, a serif countdown.
 *
 * Colours are a first pass until the reference art arrives; every value lives
 * here, so tuning it is a single-file edit.
 */
export const eldenRingPalette: Palette = {
  id: 'eldenring',
  label: 'Elden Ring',
  description: 'Пепел и потускневшее золото',

  background: '#08070A',
  surface: '#12100F',
  surfaceElevated: '#1B1815',
  surfaceSunken: '#050406',

  hairline: 'rgba(197, 160, 89, 0.18)',
  hairlineStrong: 'rgba(197, 160, 89, 0.4)',

  textPrimary: '#EDE3CE',
  textSecondary: '#A5947A',
  textTertiary: '#6B5E4C',
  textInverse: '#0A0806',

  accent: '#C5A059',
  accentSecondary: '#8C2F2F',
  accentTertiary: '#D9C08A',
  danger: '#A93226',
  warning: '#C5A059',
  success: '#7C8C4A',

  actionAccent: '#C5A059',
  tabBarActive: '#C5A059',

  scrim: 'rgba(4, 3, 5, 0.8)',
  tabBar: 'rgba(8, 7, 10, 0.97)',

  glow: '#C5A059',
  glowOpacity: 0.35,

  chamfer: 0,
  cardRadius: 6,
  buttonRadius: 4,

  timerFont: SERIF,
  timerWeight: '400',
  timerLetterSpacing: 1,
  timerFontSize: 60,
  timerLineHeight: 70,

  completionSound: 'soft',

  hud: false,
  monoLabelFont: MONO,
  watermark: null,
  hidden: true,
};

export const palettes: Record<ThemeId, Palette> = {
  oled: oledPalette,
  cyberpunk: cyberpunkPalette,
  eldenring: eldenRingPalette,
};

export const THEME_IDS: readonly ThemeId[] = THEME_ID_LIST;

/**
 * Themes the picker should offer. Hidden themes appear only once their quiz has
 * been solved; adding a theme needs no change here or in the settings screen.
 */
export function availableThemes(unlockedIds: readonly string[]): Palette[] {
  return THEME_IDS.map((id) => palettes[id]).filter(
    (palette) => !palette.hidden || unlockedIds.includes(palette.id)
  );
}

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && (THEME_IDS as readonly string[]).includes(value);
}

/**
 * The only place that decides which palette is actually rendered.
 *
 * A hidden theme needs to be in the unlocked list, so no path — imported backup,
 * hand edited database row, stale settings — can paint a locked theme. Unknown
 * ids fall back to the default palette instead of throwing.
 */
export function resolvePalette(themeId: unknown, unlockedIds: readonly string[]): Palette {
  if (isThemeId(themeId)) {
    const palette = palettes[themeId];
    if (!palette.hidden || unlockedIds.includes(palette.id)) {
      return palette;
    }
  }
  return oledPalette;
}
