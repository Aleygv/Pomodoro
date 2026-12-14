import {
  createContext,
  useContext,
  useMemo,
  type PropsWithChildren,
} from 'react';

import { isThemeId, oledPalette, palettes, type Palette } from '@/theme/palettes';

const ThemeContext = createContext<Palette>(oledPalette);

type ThemeProviderProps = PropsWithChildren<{
  /** Persisted theme id from settings; unknown values fall back to OLED. */
  themeId: string | null | undefined;
}>;

export function ThemeProvider({ themeId, children }: ThemeProviderProps) {
  const palette = useMemo<Palette>(
    () => (isThemeId(themeId) ? palettes[themeId] : oledPalette),
    [themeId]
  );

  return <ThemeContext.Provider value={palette}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Palette {
  return useContext(ThemeContext);
}

/**
 * Builds a StyleSheet from the active palette.
 *
 * `factory` must be stable (declare it at module level), otherwise the sheet is
 * rebuilt on every render.
 *
 * ```ts
 * const styles = useThemedStyles(createStyles);
 * // ...
 * const createStyles = (c: Palette) => StyleSheet.create({ ... });
 * ```
 */
export function useThemedStyles<T>(factory: (palette: Palette) => T): T {
  const palette = useTheme();
  return useMemo(() => factory(palette), [factory, palette]);
}
