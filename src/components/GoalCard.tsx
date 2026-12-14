import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PanelFrame } from '@/components/cyber/PanelFrame';
import { formatDayTitle } from '@/lib/date';
import type { GoalWithProgress } from '@/models/goal';
import { radius, spacing, typography, withAlpha } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useTheme, useThemedStyles } from '@/theme/ThemeProvider';

type GoalCardProps = {
  goal: GoalWithProgress;
  onPress: () => void;
};

/** `0 ч`, `3 ч 20 мин`, `45 мин` — avoids "0 мин из 25 ч". */
function formatProgressAmount(totalSec: number): string {
  const safe = Math.max(0, Math.round(totalSec));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.round((safe % 3600) / 60);
  if (hours === 0 && minutes === 0) {
    return '0 ч';
  }
  if (hours === 0) {
    return `${minutes} мин`;
  }
  if (minutes === 0) {
    return `${hours} ч`;
  }
  return `${hours} ч ${minutes} мин`;
}

function paceLabel(goal: GoalWithProgress): { text: string; tone: 'muted' | 'good' | 'warn' } {
  if (goal.status === 'completed') {
    return {
      text: goal.completedAt
        ? `закрыта ${formatDayTitle(new Date(goal.completedAt).toISOString().slice(0, 10))}`
        : 'закрыта',
      tone: 'good',
    };
  }
  if (goal.remainingSec === 0) {
    return { text: 'цель достигнута — можно закрыть', tone: 'good' };
  }
  if (goal.daysLeft < 0) {
    return { text: `просрочена на ${Math.abs(goal.daysLeft)} дн.`, tone: 'warn' };
  }
  if (goal.behindSchedule && goal.projectedFinishAt) {
    const projected = new Date(goal.projectedFinishAt);
    const key = `${projected.getFullYear()}-${String(projected.getMonth() + 1).padStart(2, '0')}-${String(
      projected.getDate()
    ).padStart(2, '0')}`;
    return { text: `при текущем темпе ~${formatDayTitle(key)}`, tone: 'warn' };
  }
  if (goal.dailyPaceSec > 0) {
    return { text: 'в графике', tone: 'good' };
  }
  return { text: 'пока без прогресса', tone: 'muted' };
}

export function GoalCard({ goal, onPress }: GoalCardProps) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const pace = paceLabel(goal);
  const isCompleted = goal.status === 'completed';
  const percent = Math.round(goal.ratio * 100);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Цель ${goal.title}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <PanelFrame />
      <View style={styles.header}>
        <View style={styles.titleBlock}>
          <Text style={styles.title} numberOfLines={2}>
            {goal.title}
          </Text>
          <View style={styles.categoryRow}>
            <View style={[styles.dot, { backgroundColor: goal.categoryColorHex }]} />
            <Text style={styles.category} numberOfLines={1}>
              {goal.categoryName}
            </Text>
            {isCompleted ? (
              <View style={styles.completedBadge}>
                <Ionicons name="checkmark" size={10} color={theme.success} />
                <Text style={styles.completedBadgeText}>Пройдено</Text>
              </View>
            ) : null}
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color={theme.textTertiary} />
      </View>

      <View style={styles.progressBlock}>
        <View style={styles.track}>
          <View
            style={[
              styles.fill,
              {
                width: `${Math.max(2, percent)}%`,
                backgroundColor: isCompleted ? theme.success : goal.categoryColorHex,
              },
            ]}
          />
        </View>
        <View style={styles.progressRow}>
          <Text style={styles.progressText}>
            {formatProgressAmount(goal.progressSec)} из {formatProgressAmount(goal.targetSec)}
          </Text>
          <Text style={styles.percent}>{percent}%</Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.deadline}>
          {isCompleted ? '' : `до ${formatDayTitle(goal.deadlineKey)}`}
        </Text>
        <Text
          style={[
            styles.pace,
            pace.tone === 'good' && styles.paceGood,
            pace.tone === 'warn' && styles.paceWarn,
          ]}>
          {pace.text}
        </Text>
      </View>
    </Pressable>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    card: {
      gap: spacing.md,
      padding: spacing.lg,
      borderRadius: colors.cardRadius,
      backgroundColor: colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.hud ? colors.hairlineStrong : colors.hairline,
    },
    pressed: {
      opacity: 0.75,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: spacing.md,
    },
    titleBlock: {
      flex: 1,
      gap: 4,
    },
    title: {
      ...typography.bodyStrong,
      fontSize: 16,
      color: colors.textPrimary,
    },
    categoryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: 4,
    },
    category: {
      ...typography.caption,
      color: colors.textSecondary,
      flexShrink: 1,
    },
    completedBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
      paddingHorizontal: spacing.sm,
      paddingVertical: 1,
      borderRadius: radius.pill,
      backgroundColor: withAlpha(colors.success, 0.12),
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: withAlpha(colors.success, 0.35),
      marginLeft: spacing.xs,
    },
    completedBadgeText: {
      ...typography.label,
      fontSize: 9,
      letterSpacing: 0.3,
      color: colors.success,
    },
    chevron: {
      color: colors.textTertiary,
    },
    progressBlock: {
      gap: spacing.xs,
    },
    track: {
      height: 6,
      borderRadius: colors.hud ? 1 : 3,
      backgroundColor: withAlpha('#FFFFFF', 0.07),
      overflow: 'hidden',
    },
    fill: {
      height: '100%',
      borderRadius: colors.hud ? 1 : 3,
    },
    progressRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    progressText: {
      ...typography.caption,
      color: colors.textSecondary,
      fontVariant: ['tabular-nums'],
    },
    percent: {
      ...typography.caption,
      fontWeight: '700',
      color: colors.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.sm,
    },
    deadline: {
      ...typography.caption,
      color: colors.textTertiary,
    },
    pace: {
      ...typography.caption,
      color: colors.textTertiary,
      flexShrink: 1,
      textAlign: 'right',
    },
    paceGood: {
      color: colors.success,
    },
    paceWarn: {
      color: colors.warning,
    },
  });
