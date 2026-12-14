import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '@/components/BottomSheet';
import { useDayDetail } from '@/hooks/useDayDetail';
import { formatDayTitleWithWeekday, formatDayTitleWithYear } from '@/lib/date';
import { formatDuration, formatMinutes, formatTimeRange } from '@/lib/time';
import { SESSION_STATUS_LABELS } from '@/models/session';
import { radius, spacing, typography, withAlpha } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useThemedStyles } from '@/theme/ThemeProvider';

type DayDetailSheetProps = {
  dateKey: string | null;
  onClose: () => void;
};

/** Bottom sheet with the per-category summary and the session timeline of a day. */
export function DayDetailSheet({ dateKey, onClose }: DayDetailSheetProps) {
  const styles = useThemedStyles(createStyles);
  const detail = useDayDetail(dateKey);

  return (
    <BottomSheet visible={dateKey !== null} onClose={onClose}>
      {dateKey ? (
        <>
          <View style={styles.header}>
            <View style={styles.titleBlock}>
              <Text style={styles.date}>{formatDayTitleWithYear(dateKey)}</Text>
              <Text style={styles.weekday}>{formatDayTitleWithWeekday(dateKey)}</Text>
            </View>
            <Text style={styles.total}>{formatDuration(detail.totalSec)}</Text>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.content}>
            {detail.totals.length === 0 ? (
              <Text style={styles.emptyText}>В этот день не было завершённых сессий фокуса.</Text>
            ) : (
              <>
                <View style={styles.summaryCard}>
                  {detail.totals.map((total) => {
                    const share = detail.totalSec > 0 ? total.totalSec / detail.totalSec : 0;
                    return (
                      <View key={total.categoryId} style={styles.summaryRow}>
                        <View style={styles.summaryTop}>
                          <View style={[styles.dot, { backgroundColor: total.colorHex }]} />
                          <Text style={styles.summaryName} numberOfLines={1}>
                            {total.categoryName}
                          </Text>
                          <Text style={styles.summaryMinutes}>
                            {formatMinutes(total.totalSec)}
                          </Text>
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
                                ? styles.badgeTextPartial
                                : styles.badgeTextComplete,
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
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: spacing.md,
      paddingHorizontal: spacing.xl,
      paddingBottom: spacing.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.hairline,
    },
    titleBlock: {
      gap: 2,
      flex: 1,
    },
    date: {
      ...typography.sectionTitle,
      color: colors.textPrimary,
    },
    weekday: {
      ...typography.caption,
      color: colors.textTertiary,
    },
    total: {
      ...typography.sectionTitle,
      color: colors.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    content: {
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
    dot: {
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
    badgeTextPartial: {
      color: colors.warning,
    },
    badgeTextComplete: {
      color: colors.textSecondary,
    },
    emptyText: {
      ...typography.body,
      color: colors.textSecondary,
    },
  });
