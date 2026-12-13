export { colors, spacing, radius, layout, typography, motion, categoryPalette, theme } from './tokens';

const HEX_COLOR = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/;

export function isValidHexColor(value: string): boolean {
  return HEX_COLOR.test(value.trim());
}

/** Normalizes `#abc` to `#AABBCC` and upper-cases the result. */
export function normalizeHexColor(value: string): string {
  const hex = value.trim().replace(/^#/, '');
  const expanded =
    hex.length === 3
      ? hex
          .split('')
          .map((char) => char + char)
          .join('')
      : hex;
  return `#${expanded.toUpperCase()}`;
}

/** Converts `#RRGGBB` into `rgba(r, g, b, alpha)`. Falls back to the raw input. */
export function withAlpha(hexColor: string, alpha: number): string {
  if (!isValidHexColor(hexColor)) {
    return hexColor;
  }
  const hex = normalizeHexColor(hexColor).slice(1);
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const clamped = Math.min(1, Math.max(0, alpha));
  return `rgba(${r}, ${g}, ${b}, ${clamped})`;
}

/**
 * Picks black or white text for a given background so that contrast is kept
 * on bright category colors.
 */
export function readableTextColor(hexColor: string): string {
  if (!isValidHexColor(hexColor)) {
    return '#F5F5F7';
  }
  const hex = normalizeHexColor(hexColor).slice(1);
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  // Relative luminance, sRGB approximation.
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return luminance > 0.6 ? '#08080A' : '#F5F5F7';
}
