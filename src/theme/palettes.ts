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
   * Which completion sound the theme plays. `soft` is the gentle chime,
   * `digital` is the short Night City terminal blip, `bell` is the low Elden
   * Ring temple bell.
   */
  completionSound: 'soft' | 'digital' | 'bell';

  /** Draw HUD brackets, ticks and labels on the timer screen. */
  hud: boolean;
  /**
   * Draw ornate gold filigree instead of HUD chrome. Mutually exclusive with
   * `hud`: Cyberpunk is angular and technical, Elden Ring is carved and warm.
   */
  ornate: boolean;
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
  ornate: false,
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
  ornate: false,
  monoLabelFont: MONO,
  watermark: {
    title: 'ARASAKA // CORP_TELEMETRY',
    subtitle: 'SYS.LOG // ARCHIVE_2026',
  },
  hidden: true,
};

const SERIF = Platform.select({
  ios: 'Georgia',
  android: 'Noto Serif',
  default: 'Georgia, serif',
});

/**
 * Elden Ring: tarnished gold on ash and old wood. Deliberately the opposite of
 * Cyberpunk — carved filigree instead of HUD brackets, a serif countdown, warm
 * bokeh instead of a technical grid.
 *
 * Values are sampled from the reference art: the gold reads around #C9A961 at
 * full brightness and drops to #7A6533 in shadow, while the page background is
 * a warm near-black rather than pure black.
 */
export const eldenRingPalette: Palette = {
  id: 'eldenring',
  label: 'Elden Ring',
  description: 'Пепел и потускневшее золото',

  background: '#0A0805',
  surface: '#14100A',
  surfaceElevated: '#1E1810',
  surfaceSunken: '#070604',

  hairline: 'rgba(201, 169, 97, 0.2)',
  hairlineStrong: 'rgba(201, 169, 97, 0.48)',

  textPrimary: '#EFE3C8',
  textSecondary: '#BCA87E',
  textTertiary: '#7C6B4C',
  textInverse: '#0A0805',

  accent: '#C9A961',
  accentSecondary: '#7E9AA0',
  accentTertiary: '#E8D9A8',
  danger: '#8E2F2A',
  warning: '#C9A961',
  success: '#7E8C4E',

  actionAccent: '#C9A961',
  tabBarActive: '#E0C786',

  scrim: 'rgba(5, 4, 3, 0.82)',
  tabBar: 'rgba(10, 8, 5, 0.97)',

  glow: '#C9A961',
  glowOpacity: 0.4,

  chamfer: 0,
  cardRadius: 4,
  buttonRadius: 2,

  timerFont: SERIF,
  // Android resolves 'Noto Serif' only with a non-default weight; '400' falls
  // back to the system sans, so the ornate timer keeps '600'.
  timerWeight: '600',
  timerLetterSpacing: 0.5,
  timerFontSize: 64,
  timerLineHeight: 74,

  completionSound: 'bell',

  hud: false,
  ornate: true,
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
