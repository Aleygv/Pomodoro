import Slider from '@react-native-community/slider';
import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '@/theme';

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
  tint = colors.accent,
  disabled = false,
}: SliderFieldProps) {
  return (
    <View style={[styles.container, disabled && styles.disabled]}>
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
        <Text style={[styles.value, { color: disabled ? colors.textTertiary : tint }]}>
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
        minimumTrackTintColor={tint}
        maximumTrackTintColor={colors.hairlineStrong}
        thumbTintColor={disabled ? colors.textTertiary : tint}
      />
      {helper ? <Text style={styles.helper}>{helper}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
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
