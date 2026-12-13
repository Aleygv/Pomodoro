import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '@/components/BottomSheet';
import { MonthGrid } from '@/components/calendar/MonthGrid';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import type { CategoryTotal } from '@/db/repositories/sessions';
import { useDayDetail } from '@/hooks/useDayDetail';
import { useMonthActivity } from '@/hooks/useMonthActivity';
import {
  addMonths,
  buildMonthGrid,
  formatDayTitleWithWeekday,
  formatDayTitleWithYear,
  formatMonthTitle,
  startOfMonth,
  toDateKey,
} from '@/lib/date';
import { tapFeedback } from '@/lib/feedback';
import { formatDuration, formatMinutes, formatTimeRange, pluralize } from '@/lib/time';
import { SESSION_STATUS_LABELS } from '@/models/session';
import { useSettings } from '@/store/settings';
import { colors, radius, spacing, typography, withAlpha } from '@/theme';

export default function CalendarScreen() {
  const { settings } = useSettings();
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const days = useMemo(() => buildMonthGrid(month), [month]);
  const activity = useMonthActivity(month);
  const detail = useDayDetail(selectedKey);
  const todayKey = toDateKey(new Date());

  const shiftMonth = (delta: number) => {
    tapFeedback(settings.hapticsEnabled);
    setMonth((current) => addMonths(current, delta));
  };

  const goToToday = () => {
    tapFeedback(settings.hapticsEnabled);
    const today = new Date();
    setMonth(startOfMonth(today));
    setSelectedKey(toDateKey(today));
  };

  const selectDay = (dateKey: string) => {
    tapFeedback(settings.hapticsEnabled);
    setSelectedKey(dateKey);
  };

  const closeSheet = () => setSelectedKey(null);

  return (
    <Screen>
      <ScreenHeader title="Календарь" subtitle="История фокуса по дням и категориям." />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        <View style={styles.monthHeader}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Предыдущий месяц"
            onPress={() => shiftMonth(-1)}
            hitSlop={8}
            style={({ pressed }) => [styles.navButton, pressed && styles.pressed]}>
            <Ionicons name="chevron-back" size={18} color={colors.textPrimary} />
          </Pressable>

          <View style={styles.monthTitleBlock}>
            <Text style={styles.monthTitle}>{formatMonthTitle(month)}</Text>
            <Text style={styles.monthMeta}>
              {activity.sessionCount}{' '}
              {pluralize(activity.sessionCount, ['сессия', 'сессии', 'сессий'])}
              {activity.totalSec > 0 ? ` · ${formatDuration(activity.totalSec)}` : ''}
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Следующий месяц"
            onPress={() => shiftMonth(1)}
            hitSlop={8}
            style={({ pressed }) => [styles.navButton, pressed && styles.pressed]}>
            <Ionicons name="chevron-forward" size={18} color={colors.textPrimary} />
          </Pressable>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Перейти к сегодняшнему дню"
          onPress={goToToday}
          style={({ pressed }) => [styles.todayButton, pressed && styles.pressed]}>
          <Text style={styles.todayLabel}>Сегодня</Text>
        </Pressable>

        <View style={styles.gridCard}>
          <MonthGrid
            days={days}
            month={month}
            todayKey={todayKey}
            selectedKey={selectedKey}
            activityByDate={activity.byDate}
            onSelectDay={selectDay}
          />
        </View>

        {activity.byDate.size === 0 && !activity.loading ? (
          <Text style={styles.hint}>
            За этот месяц записей нет. Завершите первый помидор на вкладке «Таймер» — и здесь
            появится цветная полоска дня.
          </Text>
        ) : (
          <Text style={styles.hint}>
            Нажмите на день, чтобы увидеть разбивку по категориям и список сессий.
          </Text>
        )}
      </ScrollView>

      <BottomSheet visible={selectedKey !== null} onClose={closeSheet}>
        {selectedKey ? (
          <>
            <View style={styles.sheetHeader}>
              <View style={styles.sheetTitleBlock}>
                <Text style={styles.sheetDate}>{formatDayTitleWithYear(selectedKey)}</Text>
                <Text style={styles.sheetWeekday}>{formatDayTitleWithWeekday(selectedKey)}</Text>
              </View>
              <Text style={styles.sheetTotal}>{formatDuration(detail.totalSec)}</Text>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.sheetContent}>
              {detail.totals.length === 0 ? (
                <Text style={styles.emptyText}>
                  В этот день не было завершённых сессий фокуса.
                </Text>
              ) : (
                <>
                  <View style={styles.summaryCard}>
                    {detail.totals.map((total) => (
                      <CategorySummaryRow
                        key={total.categoryId}
                        total={total}
                        dayTotal={detail.totalSec}
                      />
                    ))}
                  </View>

                  <Text style={styles.sectionLabel}>Сессии</Text>
                  <View style={styles.sessionList}>
                    {detail.sessions.map((session) => (
                      <View key={session.id} style={styles.sessionRow}>
                        <View
                          style={[styles.sessionAccent, { backgroundColor: session.categoryColorHex }]}
                        />
                        <View style={styles.sessionBody}>
                          <Text style={styles.sessionCategory} numberOfLines={1}>
                            {session.categoryName}
                          </Text>
                          <Text style={styles.sessionTime}>
                            {formatTimeRange(session.startedAt, session.endedAt)}
                          </Text>
                        </View>
                        <View style={styles.sessionMeta}>
                          <Text style={styles.sessionDuration}>
                            {formatMinutes(session.actualDurationSec)}
                          </Text>
                          <View
                            style={[
                              styles.badge,
                              session.status === 'partial'
                                ? styles.badgePartial
                                : styles.badgeComplete,
                            ]}>
                            <Text
                              style={[
                                styles.badgeText,
                                session.status === 'partial'
                                  ? { color: colors.warning }
                                  : { color: colors.textSecondary },
                              ]}>
                              {SESSION_STATUS_LABELS[session.status]}
                            </Text>
                          </View>
                        </View>
                      </View>
                    ))}
                  </View>
                </>
              )}
            </ScrollView>
          </>
        ) : null}
      </BottomSheet>
    </Screen>
  );
}

function CategorySummaryRow({ total, dayTotal }: { total: CategoryTotal; dayTotal: number }) {
  const share = dayTotal > 0 ? total.totalSec / dayTotal : 0;

  return (
    <View style={styles.summaryRow}>
      <View style={styles.summaryTop}>
        <View style={[styles.summaryDot, { backgroundColor: total.colorHex }]} />
        <Text style={styles.summaryName} numberOfLines={1}>
          {total.categoryName}
        </Text>
        <Text style={styles.summaryMinutes}>{formatMinutes(total.totalSec)}</Text>
      </View>
      <View style={styles.summaryTrack}>
        <View
          style={[
            styles.summaryFill,
            { width: `${Math.round(share * 100)}%`, backgroundColor: total.colorHex },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: spacing.xxxl,
    gap: spacing.md,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  navButton: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
  },
  pressed: {
    opacity: 0.7,
  },
  monthTitleBlock: {
    alignItems: 'center',
    gap: 2,
  },
  monthTitle: {
    ...typography.sectionTitle,
    color: colors.textPrimary,
  },
  monthMeta: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  todayButton: {
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairlineStrong,
  },
  todayLabel: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  gridCard: {
    backgroundColor: colors.surfaceSunken,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    padding: spacing.md,
  },
  hint: {
    ...typography.caption,
    color: colors.textTertiary,
    lineHeight: 18,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.hairline,
  },
  sheetTitleBlock: {
    gap: 2,
    flex: 1,
  },
  sheetDate: {
    ...typography.sectionTitle,
    color: colors.textPrimary,
  },
  sheetWeekday: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  sheetTotal: {
    ...typography.sectionTitle,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  sheetContent: {
    padding: spacing.xl,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  summaryCard: {
    gap: spacing.md,
  },
  summaryRow: {
    gap: spacing.xs,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  summaryDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  summaryName: {
    ...typography.body,
    color: colors.textPrimary,
    flex: 1,
  },
  summaryMinutes: {
    ...typography.bodyStrong,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  summaryTrack: {
    height: 3,
    borderRadius: 2,
    backgroundColor: withAlpha('#FFFFFF', 0.07),
    overflow: 'hidden',
  },
  summaryFill: {
    height: '100%',
    borderRadius: 2,
  },
  sectionLabel: {
    ...typography.label,
    color: colors.textTertiary,
  },
  sessionList: {
    gap: spacing.sm,
  },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingRight: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSunken,
  },
  sessionAccent: {
    width: 3,
    alignSelf: 'stretch',
    marginLeft: spacing.sm,
    borderRadius: 2,
  },
  sessionBody: {
    flex: 1,
    gap: 2,
  },
  sessionCategory: {
    ...typography.body,
    color: colors.textPrimary,
  },
  sessionTime: {
    ...typography.caption,
    color: colors.textTertiary,
    fontVariant: ['tabular-nums'],
  },
  sessionMeta: {
    alignItems: 'flex-end',
    gap: 4,
  },
  sessionDuration: {
    ...typography.bodyStrong,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  badgeComplete: {
    borderColor: colors.hairlineStrong,
    backgroundColor: withAlpha('#FFFFFF', 0.04),
  },
  badgePartial: {
    borderColor: withAlpha(colors.warning, 0.4),
    backgroundColor: withAlpha(colors.warning, 0.1),
  },
  badgeText: {
    ...typography.label,
    fontSize: 10,
    letterSpacing: 0.4,
  },
  emptyText: {
    ...typography.body,
    color: colors.textSecondary,
  },
});
