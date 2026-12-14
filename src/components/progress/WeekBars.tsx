import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { CategoryTotal } from '@/db/repositories/sessions';
import { toDateKey, weekdayShort } from '@/lib/date';
import { formatMinutes } from '@/lib/time';
import { radius, spacing, typography, withAlpha } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useTheme, useThemedStyles } from '@/theme/ThemeProvider';

type WeekBarsProps = {
  days: Date[];
  todayKey: string;
  selectedKey: string | null;
  byDate: Map<string, CategoryTotal[]>;
  totalByDate: Map<string, number>;
  maxDaySec: number;
  onSelectDay: (dateKey: string) => void;
};

const CHART_HEIGHT = 168;

export function WeekBars({
  days,
  todayKey,
  selectedKey,
  byDate,
  totalByDate,
  maxDaySec,
  onSelectDay,
}: WeekBarsProps) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  // Always leave room above the tallest bar so the chart never looks full.
  const scale = Math.max(maxDaySec, 30 * 60) * 1.15;

  return (
    <View style={styles.container}>
      {days.map((day) => {
        const dateKey = toDateKey(day);
        const totals = byDate.get(dateKey) ?? [];
        const dayTotal = totalByDate.get(dateKey) ?? 0;
        const isToday = dateKey === todayKey;
        const isSelected = dateKey === selectedKey;
        const barHeight = Math.max(dayTotal > 0 ? 3 : 0, (dayTotal / scale) * CHART_HEIGHT);

        return (
          <Pressable
            key={dateKey}
            accessibilityRole="button"
            accessibilityLabel={`${weekdayShort(day)} ${day.getDate()}, ${Math.round(
              dayTotal / 60
            )} минут`}
            onPress={() => onSelectDay(dateKey)}
            style={({ pressed }) => [styles.column, pressed && styles.pressed]}>
            <View style={styles.barArea}>
              <View
                style={[
                  styles.bar,
                  {
                    height: barHeight,
                    backgroundColor:
                      dayTotal > 0 ? undefined : withAlpha(theme.textPrimary, 0.05),
                  },
                  isSelected && styles.barSelected,
                ]}>
                {/* Stacked from the bottom: biggest category first. */}
                {[...totals].reverse().map((total) => (
                  <View
                    key={total.categoryId}
                    style={{
                      flex: total.totalSec,
                      backgroundColor: total.colorHex,
                    }}
                  />
                ))}
              </View>
            </View>

            <Text
              style={[
                styles.dayNumber,
                isToday && styles.dayNumberToday,
                isSelected && { color: theme.textPrimary },
              ]}>
              {day.getDate()}
            </Text>
            <Text style={[styles.weekday, isSelected && { color: theme.textSecondary }]}>
              {weekdayShort(day)}
            </Text>
            <Text style={styles.minutes}>{dayTotal > 0 ? formatMinutes(dayTotal) : '—'}</Text>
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
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      gap: spacing.xs,
      paddingTop: spacing.sm,
    },
    column: {
      flex: 1,
      alignItems: 'center',
      gap: 3,
    },
    pressed: {
      opacity: 0.7,
    },
    barArea: {
      height: CHART_HEIGHT,
      width: '100%',
      justifyContent: 'flex-end',
      alignItems: 'center',
    },
    bar: {
      width: '62%',
      minWidth: 12,
      borderRadius: radius.sm,
      overflow: 'hidden',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.hairline,
    },
    barSelected: {
      borderColor: colors.hairlineStrong,
    },
    dayNumber: {
      ...typography.bodyStrong,
      fontSize: 14,
      color: colors.textSecondary,
      fontVariant: ['tabular-nums'],
    },
    dayNumberToday: {
      color: colors.textPrimary,
    },
    weekday: {
      ...typography.label,
      fontSize: 9,
      letterSpacing: 0.3,
      color: colors.textTertiary,
    },
    minutes: {
      ...typography.caption,
      fontSize: 10,
      color: colors.textTertiary,
      fontVariant: ['tabular-nums'],
    },
  });
