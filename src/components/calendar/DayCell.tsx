import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { CategoryTotal } from '@/db/repositories/sessions';
import { colors, radius, typography, withAlpha } from '@/theme';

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
  const hasActivity = totals.length > 0;
  const dominant = totals[0]?.colorHex ?? null;
  const ringColor = isSelected ? (dominant ?? colors.textPrimary) : 'transparent';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${dayNumber}, ${totals.length > 0 ? 'есть сессии' : 'нет сессий'}`}
      onPress={() => onPress(dateKey)}
      style={({ pressed }) => [
        styles.cell,
        { borderColor: ringColor },
        isSelected && styles.cellSelected,
        pressed && styles.pressed,
      ]}>
      <Text
        style={[
          styles.day,
          !inMonth && styles.dayMuted,
          isToday && { color: dominant ?? colors.textPrimary, fontWeight: '700' },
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
      ) : (
        <View style={styles.barEmpty} accessible={false} />
      )}
    </Pressable>
  );
}

const CELL_HEIGHT = 54;

const styles = StyleSheet.create({
  cell: {
    flexBasis: '14.2857%',
    height: CELL_HEIGHT,
    paddingHorizontal: 5,
    paddingVertical: 7,
    marginVertical: 2,
    borderRadius: radius.md,
    borderWidth: 1.5,
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceSunken,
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
});
