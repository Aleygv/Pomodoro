import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { PropsWithChildren } from 'react';

import { colors, radius, spacing } from '@/theme';

type SurfaceProps = PropsWithChildren<{
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
}>;

/** Raised block on top of the OLED background. */
export function Surface({ children, style, padded = true }: SurfaceProps) {
  return <View style={[styles.surface, padded && styles.padded, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  surface: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
  },
  padded: {
    padding: spacing.lg,
  },
});
