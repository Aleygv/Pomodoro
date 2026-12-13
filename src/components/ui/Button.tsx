import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { selectionFeedback } from '@/lib/feedback';
import { colors, radius, readableTextColor, spacing, typography, withAlpha } from '@/theme';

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
  tint = colors.accent,
  disabled = false,
  fullWidth = true,
  hapticsEnabled = true,
  style,
}: ButtonProps) {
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
        variantStyles(variant, tint),
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}>
      <Text style={[styles.label, labelStyles(variant, tint), disabled && styles.disabledLabel]}>
        {label}
      </Text>
    </Pressable>
  );
}

function variantStyles(variant: ButtonVariant, tint: string): ViewStyle {
  switch (variant) {
    case 'primary':
      return { backgroundColor: tint, borderColor: tint };
    case 'danger':
      return {
        backgroundColor: colors.surfaceElevated,
        borderColor: withAlpha(colors.danger, 0.5),
      };
    case 'ghost':
      return { backgroundColor: 'transparent', borderColor: 'transparent' };
    case 'secondary':
    default:
      return { backgroundColor: colors.surfaceElevated, borderColor: colors.hairlineStrong };
  }
}

function labelStyles(variant: ButtonVariant, tint: string) {
  switch (variant) {
    case 'primary':
      return { color: readableTextColor(tint) };
    case 'danger':
      return { color: '#FF8B85' };
    case 'ghost':
      return { color: colors.textSecondary };
    case 'secondary':
    default:
      return { color: colors.textPrimary };
  }
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  fullWidth: {
    alignSelf: 'stretch',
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
