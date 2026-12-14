import Slider from '@react-native-community/slider';
import { StyleSheet, Text, View } from 'react-native';

import { spacing, typography } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useTheme, useThemedStyles } from '@/theme/ThemeProvider';

type SliderFieldProps = {
  label: string;
  helper?: string;
  value: number;
  minimumValue: number;
  maximumValue: number;
  step?: number;
  /** Formats the raw value for the right-hand readout. */
  formatValue?: (value: number) => string;
  onChange: (value: number) => void;
  tint?: string;
  disabled?: boolean;
};

export function SliderField({
  label,
  helper,
  value,
  minimumValue,
  maximumValue,
  step = 0.01,
  formatValue,
  onChange,
  tint,
  disabled = false,
}: SliderFieldProps) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const accent = tint ?? theme.accent;

  return (
    <View style={[styles.container, disabled && styles.disabled]}>
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
        <Text style={[styles.value, { color: disabled ? theme.textTertiary : accent }]}>
          {formatValue ? formatValue(value) : String(value)}
        </Text>
      </View>
      <Slider
        style={styles.slider}
        minimumValue={minimumValue}
        maximumValue={maximumValue}
        step={step}
        value={value}
        disabled={disabled}
        onValueChange={onChange}
        minimumTrackTintColor={accent}
        maximumTrackTintColor={theme.hairlineStrong}
        thumbTintColor={disabled ? theme.textTertiary : accent}
      />
      {helper ? <Text style={styles.helper}>{helper}</Text> : null}
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    container: {
      gap: spacing.xs,
    },
    disabled: {
      opacity: 0.45,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.md,
    },
    label: {
      ...typography.body,
      color: colors.textPrimary,
    },
    value: {
      ...typography.bodyStrong,
      fontVariant: ['tabular-nums'],
    },
    slider: {
      height: 40,
      marginHorizontal: -4,
    },
    helper: {
      ...typography.caption,
      color: colors.textTertiary,
    },
  });
