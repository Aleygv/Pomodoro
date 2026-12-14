import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '@/components/BottomSheet';
import { MonthGrid } from '@/components/calendar/MonthGrid';
import { formatDayTitleWithYear, formatMonthTitle, toDateKey } from '@/lib/date';
import { radius, spacing, typography } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useTheme, useThemedStyles } from '@/theme/ThemeProvider';

type DatePickerSheetProps = {
  visible: boolean;
  value: string;
  onSelect: (dateKey: string) => void;
  onClose: () => void;
};

const EMPTY_ACTIVITY = new Map();

/** Calendar popup for picking a deadline; reuses the month grid from the calendar. */
export function DatePickerSheet({ visible, value, onSelect, onClose }: DatePickerSheetProps) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const [month, setMonth] = useState(() => new Date());

  const days = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7;
    const start = new Date(first.getFullYear(), first.getMonth(), first.getDate() - offset);
    return Array.from(
      { length: 42 },
      (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index)
    );
  }, [month]);

  const shiftMonth = (delta: number) => {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1));
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} heightRatio={0.62}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Предыдущий месяц"
          onPress={() => shiftMonth(-1)}
          hitSlop={8}
          style={styles.navButton}>
          <Ionicons name="chevron-back" size={18} color={theme.textPrimary} />
        </Pressable>
        <View style={styles.titleBlock}>
          <Text style={styles.title}>{formatMonthTitle(month)}</Text>
          <Text style={styles.subtitle}>Выбрано: {formatDayTitleWithYear(value)}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Следующий месяц"
          onPress={() => shiftMonth(1)}
          hitSlop={8}
          style={styles.navButton}>
          <Ionicons name="chevron-forward" size={18} color={theme.textPrimary} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <MonthGrid
          days={days}
          month={month}
          todayKey={toDateKey(new Date())}
          selectedKey={value}
          activityByDate={EMPTY_ACTIVITY}
          onSelectDay={(dateKey) => {
            onSelect(dateKey);
            onClose();
          }}
        />
      </ScrollView>
    </BottomSheet>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
      paddingBottom: spacing.md,
    },
    navButton: {
      width: 36,
      height: 36,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceElevated,
    },
    titleBlock: {
      flex: 1,
      alignItems: 'center',
      gap: 2,
    },
    title: {
      ...typography.sectionTitle,
      color: colors.textPrimary,
    },
    subtitle: {
      ...typography.caption,
      color: colors.textTertiary,
    },
    content: {
      paddingHorizontal: spacing.md,
      paddingBottom: spacing.xl,
    },
  });
