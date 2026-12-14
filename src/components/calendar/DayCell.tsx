import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { CategoryTotal } from '@/db/repositories/sessions';
import { typography, withAlpha } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useTheme, useThemedStyles } from '@/theme/ThemeProvider';

type DayCellProps = {
  dayNumber: number;
  dateKey: string;
  inMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  totals: CategoryTotal[];
  onPress: (dateKey: string) => void;
};

/**
 * One calendar cell. Activity is drawn as a proportional multi-color strip,
 * so the visual weight of each category matches its minutes.
 */
export function DayCell({
  dayNumber,
  dateKey,
  inMonth,
  isToday,
  isSelected,
  totals,
  onPress,
}: DayCellProps) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const hasActivity = totals.length > 0;
  const dominant = totals[0]?.colorHex ?? null;
  const ringColor = isSelected ? (dominant ?? theme.textPrimary) : 'transparent';
  const hud = theme.hud;
  const ornate = theme.ornate;
  const highlightToday = isToday && (hud || ornate);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${dayNumber}, ${totals.length > 0 ? 'есть сессии' : 'нет сессий'}`}
      onPress={() => onPress(dateKey)}
      style={({ pressed }) => [
        styles.cell,
        // Ornate cells are a hairline table: keep their grid border unless the
        // cell is selected and has its own accent ring.
        (!ornate || isSelected) && { borderColor: ringColor },
        isSelected && styles.cellSelected,
        hud && isToday && {
          borderColor: theme.accentSecondary,
          backgroundColor: theme.surfaceElevated,
        },
        ornate && isToday && {
          borderColor: theme.accent,
          backgroundColor: theme.surfaceElevated,
        },
        pressed && styles.pressed,
      ]}>
      <Text
        style={[
          styles.day,
          !inMonth && styles.dayMuted,
          isToday && { color: dominant ?? theme.textPrimary, fontWeight: '700' },
          hud && isToday && { color: theme.textPrimary, letterSpacing: 0.5 },
          ornate && isToday && { color: theme.accentTertiary },
        ]}>
        {dayNumber}
      </Text>

      {hasActivity ? (
        <View style={styles.bar} accessible={false}>
          {totals.map((total) => (
            <View
              key={total.categoryId}
              style={{ flex: Math.max(1, total.totalSec), backgroundColor: total.colorHex }}
            />
          ))}
        </View>
      ) : highlightToday && hud ? (
        // Reference art marks today with a cyan/red pair instead of an empty slot.
        <View style={styles.todayBars} accessible={false}>
          <View style={[styles.todayBar, { backgroundColor: theme.accentSecondary }]} />
          <View style={[styles.todayBar, styles.todayBarShort, { backgroundColor: theme.accent }]} />
        </View>
      ) : highlightToday && ornate ? (
        <View style={styles.todayBars} accessible={false}>
          <View style={[styles.todayBar, { backgroundColor: theme.accentTertiary }]} />
        </View>
      ) : (
        <View style={styles.barEmpty} accessible={false} />
      )}
    </Pressable>
  );
}

const CELL_HEIGHT = 54;

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    cell: {
      flexBasis: '14.2857%',
      height: CELL_HEIGHT,
      paddingHorizontal: 5,
      paddingVertical: 7,
      marginVertical: 2,
      borderRadius: colors.ornate ? 0 : colors.cardRadius * 0.6,
      borderWidth: colors.ornate ? StyleSheet.hairlineWidth : 1.5,
      borderColor: colors.ornate ? colors.hairline : undefined,
      justifyContent: 'space-between',
      backgroundColor: colors.ornate ? 'transparent' : colors.surfaceSunken,
    },
    cellSelected: {
      backgroundColor: colors.surfaceElevated,
    },
    pressed: {
      opacity: 0.65,
    },
    day: {
      ...typography.caption,
      fontWeight: '500',
      color: colors.textPrimary,
      fontVariant: ['tabular-nums'],
      textAlign: 'center',
    },
    dayMuted: {
      color: colors.textTertiary,
      opacity: 0.55,
    },
    bar: {
      flexDirection: 'row',
      height: 4,
      borderRadius: 2,
      overflow: 'hidden',
      backgroundColor: withAlpha('#FFFFFF', 0.04),
    },
    barEmpty: {
      height: 4,
    },
    todayBars: {
      flexDirection: 'row',
      height: 3,
      gap: 2,
      justifyContent: 'center',
    },
    todayBar: {
      height: 3,
      width: 14,
    },
    todayBarShort: {
      width: 8,
    },
  });
