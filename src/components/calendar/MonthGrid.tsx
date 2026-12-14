import { StyleSheet, Text, View } from 'react-native';

import { DayCell } from '@/components/calendar/DayCell';
import type { CategoryTotal } from '@/db/repositories/sessions';
import { WEEKDAYS_SHORT, isSameMonth, toDateKey } from '@/lib/date';
import { spacing, typography } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useThemedStyles } from '@/theme/ThemeProvider';

type MonthGridProps = {
  /** Cell dates, 42 items starting on Monday. */
  days: Date[];
  month: Date;
  todayKey: string;
  selectedKey: string | null;
  activityByDate: Map<string, CategoryTotal[]>;
  onSelectDay: (dateKey: string) => void;
};

export function MonthGrid({
  days,
  month,
  todayKey,
  selectedKey,
  activityByDate,
  onSelectDay,
}: MonthGridProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <View>
      <View style={styles.weekdays}>
        {WEEKDAYS_SHORT.map((label) => (
          <Text key={label} style={styles.weekday}>
            {label}
          </Text>
        ))}
      </View>

      <View style={styles.grid}>
        {days.map((date) => {
          const dateKey = toDateKey(date);
          return (
            <DayCell
              key={dateKey}
              dateKey={dateKey}
              dayNumber={date.getDate()}
              inMonth={isSameMonth(date, month)}
              isToday={dateKey === todayKey}
              isSelected={dateKey === selectedKey}
              totals={activityByDate.get(dateKey) ?? []}
              onPress={onSelectDay}
            />
          );
        })}
      </View>
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    weekdays: {
      flexDirection: 'row',
      paddingBottom: spacing.sm,
    },
    weekday: {
      ...typography.label,
      flexBasis: '14.2857%',
      textAlign: 'center',
      color: colors.textTertiary,
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
    },
  });
