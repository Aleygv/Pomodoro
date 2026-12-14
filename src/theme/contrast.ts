/**
 * Text tone selection for photo backgrounds.
 *
 * A black scrim at opacity `a` multiplies every sRGB channel by `(1 - a)`.
 * Luminance is not linear in sRGB, so the helpers below go through the sRGB
 * transfer function instead of multiplying luminance directly. That keeps the
 * decision accurate for bright photos, which is exactly where white text used
 * to disappear.
 */

import type { RgbColor } from '@/lib/blurhash';

/** WCAG relative luminance of an sRGB colour, 0 (black) .. 1 (white). */
export function relativeLuminance({ r, g, b }: RgbColor): number {
  const channel = (value: number) => luminanceFromSrgb(Math.min(255, Math.max(0, value)) / 255);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** Linear luminance of a grey sRGB value in 0..1. */
function luminanceFromSrgb(channel: number): number {
  const value = Math.min(1, Math.max(0, channel));
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

/** Inverse of {@link luminanceFromSrgb}: grey sRGB value for a luminance. */
function srgbFromLuminance(luminance: number): number {
  const value = Math.min(1, Math.max(0, luminance));
  return value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;
}

/** Luminance of the surface after a black scrim is composited on top. */
export function luminanceAfterBlackScrim(luminance: number, opacity: number): number {
  const clampedOpacity = Math.min(1, Math.max(0, opacity));
  const grey = srgbFromLuminance(luminance);
  return luminanceFromSrgb(grey * (1 - clampedOpacity));
}

/** Scrim opacity needed to bring a surface down to `target` luminance. */
function scrimForTarget(luminance: number, target: number): number {
  if (luminance <= target) {
    return 0;
  }
  const grey = srgbFromLuminance(luminance);
  const targetGrey = srgbFromLuminance(target);
  if (grey <= 0) {
    return 0;
  }
  return Math.min(1, Math.max(0, 1 - targetGrey / grey));
}

/**
 * Above this the background is light enough that white text drops below a 3:1
 * contrast ratio, so the tone flips to dark. Chosen from WCAG maths: white text
 * (`L ≈ 0.93`) needs `L_bg ≤ 0.28` to keep 3:1, which is the requirement for
 * large text like the timer.
 */
export const LIGHT_SURFACE_THRESHOLD = 0.28;

/** Mid-tones are pushed down to this luminance so light text keeps ~3.6:1. */
const COMFORTABLE_DARK = 0.22;

export type TextTone = 'on-dark' | 'on-light';

export type SurfacePalette = {
  tone: TextTone;
  /** Scrim opacity to actually render (never below the user's setting). */
  scrimOpacity: number;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  /** Circular progress track. */
  track: string;
  /** Hairlines and card borders drawn over the photo. */
  hairline: string;
  hairlineStrong: string;
  chipBackground: string;
  chipBorder: string;
  chipText: string;
  chipTextActive: string;
  badgeBackground: string;
  badgeBorder: string;
};

const ON_DARK: Omit<SurfacePalette, 'scrimOpacity'> = {
  tone: 'on-dark',
  textPrimary: '#F5F5F7',
  textSecondary: '#C7C7CF',
  textTertiary: '#9A9AA4',
  track: 'rgba(255, 255, 255, 0.10)',
  hairline: 'rgba(255, 255, 255, 0.10)',
  hairlineStrong: 'rgba(255, 255, 255, 0.22)',
  chipBackground: 'rgba(0, 0, 0, 0.35)',
  chipBorder: 'rgba(255, 255, 255, 0.10)',
  chipText: '#C7C7CF',
  chipTextActive: '#FFFFFF',
  badgeBackground: 'rgba(0, 0, 0, 0.35)',
  badgeBorder: 'rgba(255, 255, 255, 0.22)',
};

const ON_LIGHT: Omit<SurfacePalette, 'scrimOpacity'> = {
  tone: 'on-light',
  textPrimary: '#0A0A0C',
  textSecondary: '#33333B',
  textTertiary: '#5A5A64',
  track: 'rgba(0, 0, 0, 0.14)',
  hairline: 'rgba(0, 0, 0, 0.12)',
  hairlineStrong: 'rgba(0, 0, 0, 0.24)',
  chipBackground: 'rgba(255, 255, 255, 0.55)',
  chipBorder: 'rgba(0, 0, 0, 0.12)',
  chipText: '#33333B',
  chipTextActive: '#0A0A0C',
  badgeBackground: 'rgba(255, 255, 255, 0.55)',
  badgeBorder: 'rgba(0, 0, 0, 0.24)',
};

/**
 * Picks the text tone for a photo background.
 *
 * - `luminance === undefined`: no photo at all — pure black surface, light text,
 *   full black fill.
 * - `luminance === null`: photo exists but was not measured yet — keep the
 *   user's scrim and the light text (the previous behaviour) instead of
 *   blanking the image.
 * - After the user's scrim the surface is light enough: keep it and switch to
 *   dark text, so the photo stays visible instead of being crushed to black.
 * - Mid-tone: keep light text but add just enough scrim to guarantee contrast.
 */
export function resolveSurface(
  luminance: number | null | undefined,
  overlayOpacity: number
): SurfacePalette {
  if (luminance === undefined) {
    return { ...ON_DARK, scrimOpacity: 1 };
  }

  const clampedOpacity = Math.min(1, Math.max(0, overlayOpacity));

  if (luminance === null || !Number.isFinite(luminance)) {
    return { ...ON_DARK, scrimOpacity: clampedOpacity };
  }

  const clampedLuminance = Math.min(1, Math.max(0, luminance));
  const effective = luminanceAfterBlackScrim(clampedLuminance, clampedOpacity);

  if (effective >= LIGHT_SURFACE_THRESHOLD) {
    return { ...ON_LIGHT, scrimOpacity: clampedOpacity };
  }

  if (effective > COMFORTABLE_DARK) {
    const needed = scrimForTarget(clampedLuminance, COMFORTABLE_DARK);
    return { ...ON_DARK, scrimOpacity: Math.max(clampedOpacity, needed) };
  }

  return { ...ON_DARK, scrimOpacity: clampedOpacity };
}

/** Rough text colour for a plain dark UI, used when no photo is set. */
export function isLightTone(palette: SurfacePalette): boolean {
  return palette.tone === 'on-light';
}
