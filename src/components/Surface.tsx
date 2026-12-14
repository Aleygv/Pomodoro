import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { spacing } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useThemedStyles } from '@/theme/ThemeProvider';

type SurfaceProps = PropsWithChildren<{
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
}>;

/** Raised block on top of the background. */
export function Surface({ children, style, padded = true }: SurfaceProps) {
  const styles = useThemedStyles(createStyles);

  return <View style={[styles.surface, padded && styles.padded, style]}>{children}</View>;
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    surface: {
      backgroundColor: colors.surface,
      borderRadius: colors.cardRadius,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.hairline,
    },
    padded: {
      padding: spacing.lg,
    },
  });
