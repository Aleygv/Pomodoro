import { Platform, type TextStyle } from 'react-native';

/**
 * True OLED palette: the base surface is pure black so that pixels are
 * physically switched off on OLED panels. Everything else is a very dark
 * grey or a translucent white hairline.
 */
export const colors = {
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
  danger: '#FF453A',
  warning: '#FFB020',
  success: '#32D74B',

  /** Scrim used behind bottom sheets and modal dialogs. */
  scrim: 'rgba(0, 0, 0, 0.65)',
  /** Compact, slightly translucent tab bar. */
  tabBar: 'rgba(6, 6, 7, 0.94)',
} as const;

/** Vivid accents that stay readable on pure black. */
export const categoryPalette = [
  '#FF6B4A',
  '#FFB020',
  '#F2E14C',
  '#A3E635',
  '#34D399',
  '#22D3EE',
  '#38BDF8',
  '#818CF8',
  '#C084FC',
  '#F472B6',
  '#FB7185',
  '#E5E7EB',
] as const;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 40,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
} as const;

export const layout = {
  screenPadding: spacing.xl,
  minTouchTarget: 48,
  tabBarHeight: 58,
} as const;

const tabularNumbers: TextStyle['fontVariant'] = ['tabular-nums'];

export const typography = {
  displayTimer: {
    fontSize: 84,
    lineHeight: 92,
    fontWeight: '200',
    letterSpacing: -3,
    fontVariant: tabularNumbers,
  },
  title: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  sectionTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  body: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '400',
  },
  bodyStrong: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '400',
  },
  label: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  mono: {
    fontSize: 15,
    lineHeight: 20,
    fontVariant: tabularNumbers,
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
  },
} satisfies Record<string, TextStyle>;

export const motion = {
  fast: 140,
  normal: 220,
  slow: 320,
} as const;

export const theme = { colors, spacing, radius, layout, typography, motion, categoryPalette } as const;
