import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { selectionFeedback } from '@/lib/feedback';
import { readableTextColor, spacing, typography, withAlpha } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useTheme, useThemedStyles } from '@/theme/ThemeProvider';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  /** Accent used by the primary variant, usually the category color. */
  tint?: string;
  disabled?: boolean;
  fullWidth?: boolean;
  hapticsEnabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  label,
  onPress,
  variant = 'secondary',
  tint,
  disabled = false,
  fullWidth = true,
  hapticsEnabled = true,
  style,
}: ButtonProps) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const accent = tint ?? theme.accent;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        selectionFeedback(hapticsEnabled);
        onPress();
      }}
      style={({ pressed }) => [
        styles.base,
        fullWidth && styles.fullWidth,
        variantStyles(variant, accent, theme),
        variant === 'primary' && theme.glowOpacity > 0 ? styles.glow : null,
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}>
      <Text
        style={[
          styles.label,
          labelStyles(variant, accent, theme),
          disabled && styles.disabledLabel,
        ]}>
        {label}
      </Text>
    </Pressable>
  );
}

function variantStyles(variant: ButtonVariant, tint: string, theme: Palette): ViewStyle {
  switch (variant) {
    case 'primary':
      return { backgroundColor: tint, borderColor: tint };
    case 'danger':
      return {
        backgroundColor: theme.surfaceElevated,
        borderColor: withAlpha(theme.danger, 0.5),
      };
    case 'ghost':
      return { backgroundColor: 'transparent', borderColor: 'transparent' };
    case 'secondary':
    default:
      return { backgroundColor: theme.surfaceElevated, borderColor: theme.hairlineStrong };
  }
}

function labelStyles(variant: ButtonVariant, tint: string, theme: Palette) {
  switch (variant) {
    case 'primary':
      return { color: readableTextColor(tint) };
    case 'danger':
      return { color: theme.danger };
    case 'ghost':
      return { color: theme.textSecondary };
    case 'secondary':
    default:
      return { color: theme.textPrimary };
  }
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    base: {
      minHeight: 52,
      borderRadius: colors.buttonRadius,
      borderWidth: StyleSheet.hairlineWidth,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: spacing.xl,
    },
    fullWidth: {
      alignSelf: 'stretch',
    },
    glow: {
      shadowColor: colors.glow,
      shadowOpacity: colors.glowOpacity,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 0 },
      elevation: 6,
    },
    pressed: {
      opacity: 0.78,
    },
    disabled: {
      opacity: 0.4,
    },
    label: {
      ...typography.bodyStrong,
      letterSpacing: 0.1,
    },
    disabledLabel: {
      opacity: 0.8,
    },
  });
