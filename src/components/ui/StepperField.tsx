import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { tapFeedback } from '@/lib/feedback';
import { radius, spacing, typography } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useTheme, useThemedStyles } from '@/theme/ThemeProvider';

type StepperFieldProps = {
  label: string;
  helper?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
  error?: string;
  hapticsEnabled?: boolean;
  disabled?: boolean;
};

/** Numeric field with large tap targets instead of a keyboard. */
export function StepperField({
  label,
  helper,
  value,
  min,
  max,
  step = 1,
  unit,
  onChange,
  error,
  hapticsEnabled = true,
  disabled = false,
}: StepperFieldProps) {
  const styles = useThemedStyles(createStyles);
  const canDecrease = !disabled && value - step >= min;
  const canIncrease = !disabled && value + step <= max;

  const change = (delta: number) => {
    tapFeedback(hapticsEnabled);
    onChange(Math.min(max, Math.max(min, value + delta)));
  };

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <View style={styles.textBlock}>
          <Text style={[styles.label, disabled && styles.dimmed]}>{label}</Text>
          {helper ? <Text style={styles.helper}>{helper}</Text> : null}
        </View>

        <View style={styles.controls}>
          <StepButton
            icon="remove"
            disabled={!canDecrease}
            onPress={() => change(-step)}
            accessibilityLabel={`Уменьшить: ${label}`}
          />
          <View style={styles.valueBox}>
            <Text style={[styles.value, disabled && styles.dimmed]}>{value}</Text>
            {unit ? <Text style={styles.unit}>{unit}</Text> : null}
          </View>
          <StepButton
            icon="add"
            disabled={!canIncrease}
            onPress={() => change(step)}
            accessibilityLabel={`Увеличить: ${label}`}
          />
        </View>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

function StepButton({
  icon,
  onPress,
  disabled,
  accessibilityLabel,
}: {
  icon: 'add' | 'remove';
  onPress: () => void;
  disabled: boolean;
  accessibilityLabel: string;
}) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        styles.stepButton,
        disabled && styles.stepButtonDisabled,
        pressed && !disabled && styles.stepButtonPressed,
      ]}>
      <Ionicons
        name={icon}
        size={18}
        color={disabled ? theme.textTertiary : theme.textPrimary}
      />
    </Pressable>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    container: {
      gap: spacing.xs,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.md,
      minHeight: 56,
    },
    textBlock: {
      flex: 1,
      gap: 2,
    },
    label: {
      ...typography.body,
      color: colors.textPrimary,
    },
    helper: {
      ...typography.caption,
      color: colors.textTertiary,
    },
    controls: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    stepButton: {
      width: 40,
      height: 40,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceElevated,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.hairline,
    },
    stepButtonPressed: {
      backgroundColor: colors.surface,
      opacity: 0.8,
    },
    stepButtonDisabled: {
      opacity: 0.35,
    },
    valueBox: {
      minWidth: 62,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: 3,
    },
    value: {
      ...typography.bodyStrong,
      color: colors.textPrimary,
      fontVariant: ['tabular-nums'],
      fontSize: 17,
    },
    unit: {
      ...typography.caption,
      color: colors.textTertiary,
    },
    dimmed: {
      color: colors.textTertiary,
    },
    error: {
      ...typography.caption,
      color: colors.danger,
    },
  });
