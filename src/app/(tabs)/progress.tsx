import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { MonthGrid } from '@/components/calendar/MonthGrid';
import { DayDetailSheet } from '@/components/progress/DayDetailSheet';
import { WeekBars } from '@/components/progress/WeekBars';
import { YearHeatmap } from '@/components/progress/YearHeatmap';
import { PanelFrame } from '@/components/cyber/PanelFrame';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SegmentedControl, type SegmentedOption } from '@/components/ui/SegmentedControl';
import type { CategoryTotal } from '@/db/repositories/sessions';
import { useRangeActivity } from '@/hooks/useRangeActivity';
import {
  addDays,
  addMonths,
  buildMonthGrid,
  buildWeek,
  buildYearWeeks,
  formatMonthTitle,
  formatWeekRange,
  formatYearTitle,
  monthDateKeyRange,
  toDateKey,
  weekDateKeyRange,
  yearDateKeyRange,
} from '@/lib/date';
import { tapFeedback } from '@/lib/feedback';
import { formatDuration, formatMinutes, pluralize } from '@/lib/time';
import { useSettings } from '@/store/settings';
import { radius, spacing, typography, withAlpha } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useTheme, useThemedStyles } from '@/theme/ThemeProvider';

type ViewMode = 'week' | 'month' | 'year';

const VIEW_OPTIONS: readonly SegmentedOption<ViewMode>[] = [
  { value: 'week', label: 'Неделя' },
  { value: 'month', label: 'Месяц' },
  { value: 'year', label: 'Год' },
];

export default function ProgressScreen() {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const { settings } = useSettings();
  const [mode, setMode] = useState<ViewMode>('month');
  const [anchor, setAnchor] = useState(() => new Date());
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const todayKey = toDateKey(new Date());
  const year = anchor.getFullYear();

  const range = useMemo(() => {
    if (mode === 'week') return weekDateKeyRange(anchor);
    if (mode === 'year') return yearDateKeyRange(year);
    return monthDateKeyRange(anchor);
  }, [anchor, mode, year]);

  const activity = useRangeActivity(range.startKey, range.endKey);

  const weekDays = useMemo(() => buildWeek(anchor), [anchor]);
  const monthDays = useMemo(() => buildMonthGrid(anchor), [anchor]);
  const yearWeeks = useMemo(() => buildYearWeeks(year), [year]);

  const periodTotals = useMemo(() => {
    const map = new Map<string, CategoryTotal>();
    for (const totals of activity.byDate.values()) {
      for (const total of totals) {
        const existing = map.get(total.categoryId);
        if (existing) {
          existing.totalSec += total.totalSec;
          existing.sessionCount += total.sessionCount;
        } else {
          map.set(total.categoryId, { ...total });
        }
      }
    }
    return [...map.values()].sort((a, b) => b.totalSec - a.totalSec);
  }, [activity.byDate]);

  const shift = (direction: -1 | 1) => {
    tapFeedback(settings.hapticsEnabled);
    if (mode === 'week') {
      setAnchor((current) => addDays(current, direction * 7));
    } else if (mode === 'year') {
      setAnchor((current) => new Date(current.getFullYear() + direction, 0, 1));
    } else {
      setAnchor((current) => addMonths(current, direction));
    }
  };

  const goToToday = () => {
    tapFeedback(settings.hapticsEnabled);
    setAnchor(new Date());
    if (mode !== 'year') {
      setSelectedKey(todayKey);
    }
  };

  const changeMode = (next: ViewMode) => {
    setMode(next);
    setSelectedKey(null);
    setAnchor(new Date());
  };

  const title =
    mode === 'week'
      ? formatWeekRange(anchor)
      : mode === 'year'
        ? formatYearTitle(year)
        : formatMonthTitle(anchor);

  const selectDay = (dateKey: string) => {
    tapFeedback(settings.hapticsEnabled);
    setSelectedKey(dateKey);
  };

  return (
    <Screen>
      <ScreenHeader title="Прогресс" subtitle="История фокуса: неделя, месяц и весь год." />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <SegmentedControl
          options={VIEW_OPTIONS}
          value={mode}
          onChange={changeMode}
          hapticsEnabled={settings.hapticsEnabled}
        />

        <View style={styles.periodHeader}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Предыдущий период"
            onPress={() => shift(-1)}
            hitSlop={8}
            style={({ pressed }) => [styles.navButton, pressed && styles.pressed]}>
            <Ionicons name="chevron-back" size={18} color={theme.textPrimary} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Текущий период"
            onPress={goToToday}
            style={({ pressed }) => [styles.titleBlock, pressed && styles.pressed]}>
            <Text style={styles.periodTitle}>{title}</Text>
            <Text style={styles.periodMeta}>
              {activity.sessionCount}{' '}
              {pluralize(activity.sessionCount, ['сессия', 'сессии', 'сессий'])}
              {activity.totalSec > 0 ? ` · ${formatDuration(activity.totalSec)}` : ''}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Следующий период"
            onPress={() => shift(1)}
            hitSlop={8}
            style={({ pressed }) => [styles.navButton, pressed && styles.pressed]}>
            <Ionicons name="chevron-forward" size={18} color={theme.textPrimary} />
          </Pressable>
        </View>

        <View style={styles.viewCard}>
          <PanelFrame plus />
          {mode === 'week' ? (
            <WeekBars
              days={weekDays}
              todayKey={todayKey}
              selectedKey={selectedKey}
              byDate={activity.byDate}
              totalByDate={activity.totalByDate}
              maxDaySec={activity.maxDaySec}
              onSelectDay={selectDay}
            />
          ) : mode === 'month' ? (
            <MonthGrid
              days={monthDays}
              month={anchor}
              todayKey={todayKey}
              selectedKey={selectedKey}
              activityByDate={activity.byDate}
              onSelectDay={selectDay}
            />
          ) : (
            <YearHeatmap
              year={year}
              weeks={yearWeeks}
              totalByDate={activity.totalByDate}
              colorByDate={activity.colorByDate}
              maxDaySec={activity.maxDaySec}
              selectedKey={selectedKey}
              onSelectDay={selectDay}
            />
          )}
        </View>

        {periodTotals.length > 0 ? (
          <View>
            <Text style={styles.sectionLabel}>По категориям</Text>
            <View style={styles.categoryCard}>
              <PanelFrame />
              {periodTotals.map((total) => {
                const share = activity.totalSec > 0 ? total.totalSec / activity.totalSec : 0;
                return (
                  <View key={total.categoryId} style={styles.categoryRow}>
                    <View style={styles.categoryTop}>
                      <View style={[styles.dot, { backgroundColor: total.colorHex }]} />
                      <Text style={styles.categoryName} numberOfLines={1}>
                        {total.categoryName}
                      </Text>
                      <Text style={styles.categoryMinutes}>{formatMinutes(total.totalSec)}</Text>
                    </View>
                    <View style={styles.track}>
                      <View
                        style={[
                          styles.fill,
                          {
                            width: `${Math.round(share * 100)}%`,
                            backgroundColor: total.colorHex,
                          },
                        ]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        ) : (
          <Text style={styles.hint}>
            {activity.loading
              ? 'Загрузка…'
              : 'За этот период записей нет. Завершите первый помидор на вкладке «Таймер».'}
          </Text>
        )}

        <Text style={styles.hint}>
          Нажмите на день, чтобы увидеть разбивку по категориям и список сессий.
        </Text>
      </ScrollView>

      <DayDetailSheet dateKey={selectedKey} onClose={() => setSelectedKey(null)} />
    </Screen>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
  content: {
    paddingBottom: spacing.xxxl,
    gap: spacing.lg,
  },
  periodHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  navButton: {
    width: 40,
    height: 40,
    borderRadius: colors.hud ? 2 : radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hud ? colors.hairlineStrong : colors.hairline,
  },
  pressed: {
    opacity: 0.7,
  },
  titleBlock: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  periodTitle: {
    ...typography.sectionTitle,
    color: colors.textPrimary,
  },
  periodMeta: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  viewCard: {
    backgroundColor: colors.surfaceSunken,
    borderRadius: colors.hud ? colors.cardRadius : radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    padding: spacing.md,
  },
  sectionLabel: {
    ...typography.label,
    color: colors.textTertiary,
    marginBottom: spacing.sm,
  },
  categoryCard: {
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: colors.hud ? colors.cardRadius : radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
  },
  categoryRow: {
    gap: spacing.xs,
  },
  categoryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  categoryName: {
    ...typography.body,
    color: colors.textPrimary,
    flex: 1,
  },
  categoryMinutes: {
    ...typography.bodyStrong,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 3,
    borderRadius: 2,
    backgroundColor: withAlpha('#FFFFFF', 0.07),
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 2,
  },
  hint: {
    ...typography.caption,
    color: colors.textTertiary,
    lineHeight: 18,
  },
});
