import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { CategoryDot } from '@/components/CategoryDot';
import { selectionFeedback } from '@/lib/feedback';
import type { Category } from '@/models/category';
import { radius, spacing, typography, withAlpha } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useTheme, useThemedStyles } from '@/theme/ThemeProvider';

type CategoryChipsProps = {
  categories: Category[];
  selectedId: string | null;
  /** While a timer is running or paused the selection is locked. */
  disabled?: boolean;
  onSelect: (id: string) => void;
  hapticsEnabled?: boolean;
  /** Palette overrides so chips stay readable on photo backgrounds. */
  background?: string;
  borderColor?: string;
  textColor?: string;
  activeTextColor?: string;
};

export function CategoryChips({
  categories,
  selectedId,
  disabled = false,
  onSelect,
  hapticsEnabled = true,
  background,
  borderColor,
  textColor,
  activeTextColor,
}: CategoryChipsProps) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.content}
      style={styles.scroll}>
      {categories.map((category) => {
        const isSelected = category.id === selectedId;
        return (
          <Pressable
            key={category.id}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected, disabled }}
            accessibilityLabel={`Категория ${category.name}`}
            disabled={disabled}
            onPress={() => {
              selectionFeedback(hapticsEnabled);
              onSelect(category.id);
            }}
            style={({ pressed }) => [
              styles.chip,
              { backgroundColor: background ?? withAlpha('#000000', 0.35) },
              { borderColor: borderColor ?? theme.hairline },
              isSelected && {
                backgroundColor: withAlpha(category.colorHex, 0.2),
                borderColor: withAlpha(category.colorHex, 0.65),
              },
              disabled && !isSelected && styles.dimmed,
              pressed && !disabled && styles.pressed,
            ]}>
            <CategoryDot color={category.colorHex} size={8} />
            <Text
              numberOfLines={1}
              style={[
                styles.label,
                {
                  color: isSelected
                    ? (activeTextColor ?? theme.textPrimary)
                    : (textColor ?? theme.textSecondary),
                },
                isSelected && styles.labelActive,
              ]}>
              {category.name}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    scroll: {
      marginHorizontal: -spacing.xl,
    },
    content: {
      paddingHorizontal: spacing.xl,
      gap: spacing.sm,
    },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm + 2,
      borderRadius: colors.hud ? 1 : radius.pill,
      borderWidth: StyleSheet.hairlineWidth,
    },
    dimmed: {
      opacity: 0.45,
    },
    pressed: {
      opacity: 0.7,
    },
    label: {
      ...typography.caption,
      fontWeight: '600',
      maxWidth: 160,
      letterSpacing: colors.hud ? 0.5 : 0,
    },
    labelActive: {
      fontWeight: '700',
    },
  });
