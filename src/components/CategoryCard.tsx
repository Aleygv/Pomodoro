import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { describeCategory, type Category } from '@/models/category';
import { radius, spacing, typography, withAlpha } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useTheme, useThemedStyles } from '@/theme/ThemeProvider';

type CategoryCardProps = {
  category: Category;
  onPress: () => void;
};

export function CategoryCard({ category, onPress }: CategoryCardProps) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const longBreak = category.longBreakSec === null ? null : Math.round(category.longBreakSec / 60);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Категория ${category.name}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={[styles.accent, { backgroundColor: category.colorHex }]} />

      <View style={styles.body}>
        <View style={styles.titleRow}>
          {category.backgroundImagePath ? (
            <Image
              source={{ uri: category.backgroundImagePath }}
              style={styles.thumb}
              contentFit="cover"
              accessible={false}
            />
          ) : null}
          <Text style={styles.name} numberOfLines={1}>
            {category.name}
          </Text>
        </View>

        <Text style={styles.meta} numberOfLines={1}>
          {describeCategory(category)}
          {longBreak ? ` · длинный ${longBreak} мин` : ''}
        </Text>
      </View>

      <Ionicons name="chevron-forward" size={18} color={theme.textTertiary} />
    </Pressable>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingVertical: spacing.md,
      paddingRight: spacing.lg,
      paddingLeft: spacing.md,
      borderRadius: colors.cardRadius,
      backgroundColor: colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.hairline,
      overflow: 'hidden',
    },
    pressed: {
      opacity: 0.75,
    },
    accent: {
      width: 4,
      alignSelf: 'stretch',
      borderRadius: radius.pill,
    },
    body: {
      flex: 1,
      gap: 3,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    thumb: {
      width: 22,
      height: 22,
      borderRadius: 6,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: withAlpha('#FFFFFF', 0.15),
    },
    name: {
      ...typography.bodyStrong,
      color: colors.textPrimary,
      flexShrink: 1,
    },
    meta: {
      ...typography.caption,
      color: colors.textSecondary,
    },
  });
