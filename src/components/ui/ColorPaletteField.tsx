import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { selectionFeedback } from '@/lib/feedback';
import { categoryPalette, normalizeHexColor, radius, spacing, typography, withAlpha } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useThemedStyles } from '@/theme/ThemeProvider';

type ColorPaletteFieldProps = {
  label: string;
  value: string;
  onChange: (hex: string) => void;
  hapticsEnabled?: boolean;
};

export function ColorPaletteField({
  label,
  value,
  onChange,
  hapticsEnabled = true,
}: ColorPaletteFieldProps) {
  const styles = useThemedStyles(createStyles);
  const selected = normalizeHexColor(value);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.grid}>
        {categoryPalette.map((color) => {
          const isSelected = normalizeHexColor(color) === selected;
          return (
            <Pressable
              key={color}
              accessibilityRole="radio"
              accessibilityLabel={`Цвет ${color}`}
              accessibilityState={{ selected: isSelected, checked: isSelected }}
              onPress={() => {
                selectionFeedback(hapticsEnabled);
                onChange(color);
              }}
              style={({ pressed }) => [
                styles.swatchWrap,
                isSelected && { borderColor: color },
                pressed && styles.pressed,
              ]}>
              <View style={[styles.swatch, { backgroundColor: color }]}>
                {isSelected ? <Ionicons name="checkmark" size={16} color="#08080A" /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.hint}>Текущий: {selected}</Text>
    </View>
  );
}

const SWATCH_SIZE = 44;

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    container: {
      gap: spacing.sm,
    },
    label: {
      ...typography.label,
      color: colors.textTertiary,
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    swatchWrap: {
      width: SWATCH_SIZE + 8,
      height: SWATCH_SIZE + 8,
      borderRadius: radius.pill,
      borderWidth: 2,
      borderColor: 'transparent',
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: {
      opacity: 0.7,
    },
    swatch: {
      width: SWATCH_SIZE,
      height: SWATCH_SIZE,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: withAlpha('#FFFFFF', 0.12),
    },
    hint: {
      ...typography.caption,
      color: colors.textTertiary,
      fontVariant: ['tabular-nums'],
    },
  });
