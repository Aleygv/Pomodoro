import { Pressable, StyleSheet, Text, View } from 'react-native';

import { selectionFeedback } from '@/lib/feedback';
import { radius, spacing, typography } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useTheme, useThemedStyles } from '@/theme/ThemeProvider';

export type SegmentedOption<T extends string> = {
  value: T;
  label: string;
};

type SegmentedControlProps<T extends string> = {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  hapticsEnabled?: boolean;
};

/** Compact pill switcher used for Неделя / Месяц / Год. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  hapticsEnabled = true,
}: SegmentedControlProps<T>) {
  const styles = useThemedStyles(createStyles);
  const colors = useTheme();

  return (
    <View style={styles.container} accessibilityRole="tablist">
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={option.label}
            onPress={() => {
              if (isSelected) return;
              selectionFeedback(hapticsEnabled);
              onChange(option.value);
            }}
            style={({ pressed }) => [
              styles.segment,
              isSelected && styles.segmentActive,
              pressed && !isSelected && styles.pressed,
            ]}>
            <Text style={[styles.label, isSelected && styles.labelActive]}>{option.label}</Text>
            {isSelected && colors.hud ? (
              <View style={styles.activeBars} pointerEvents="none">
                <View style={{ flex: 1, backgroundColor: colors.accentSecondary }} />
                <View style={{ flex: 1, backgroundColor: colors.accentTertiary }} />
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      padding: 3,
      borderRadius: colors.hud ? 2 : radius.pill,
      backgroundColor: colors.surfaceSunken,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.hud ? colors.hairlineStrong : colors.hairline,
    },
    segment: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: spacing.sm,
      borderRadius: colors.hud ? 1 : radius.pill,
    },
    segmentActive: {
      backgroundColor: colors.hud ? colors.accent : colors.surfaceElevated,
      ...(colors.hud
        ? {
            borderWidth: 1,
            borderColor: colors.accentSecondary,
            shadowColor: colors.glow,
            shadowOpacity: colors.glowOpacity,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 0 },
          }
        : {}),
    },
    /** Cyan + red underline pair under the active segment. */
    activeBars: {
      position: 'absolute',
      bottom: -3,
      left: '12%',
      right: '12%',
      height: 2,
      flexDirection: 'row',
      gap: 2,
    },
    pressed: {
      opacity: 0.7,
    },
    label: {
      ...typography.caption,
      fontWeight: '600',
      color: colors.textTertiary,
    },
    labelActive: {
      color: colors.hud ? colors.textPrimary : colors.textPrimary,
      fontWeight: colors.hud ? '700' : '600',
      letterSpacing: colors.hud ? 0.6 : 0,
    },
  });
