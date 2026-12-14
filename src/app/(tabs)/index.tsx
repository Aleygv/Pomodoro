import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CategoryChips } from '@/components/CategoryChips';
import { ProgressRing } from '@/components/ProgressRing';
import { SeriesDots } from '@/components/SeriesDots';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { tapFeedback } from '@/lib/feedback';
import { formatClock, formatDuration } from '@/lib/time';
import { PHASE_LABELS, isBreakPhase, countsAsPomodoro, minimumRecordableSec, POMODORO_COMPLETE_RATIO } from '@/models/timer';
import { useCategories } from '@/store/categories';
import { useSettings } from '@/store/settings';
import { useTimer } from '@/store/timer';
import { useToast } from '@/store/toast';
import { colors, radius, spacing, typography, withAlpha } from '@/theme';
import { resolveSurface } from '@/theme/contrast';

export default function TimerScreen() {
  const { categories, loading } = useCategories();
  const { settings } = useSettings();
  const { showToast } = useToast();
  const timer = useTimer();
  const [partialDialogVisible, setPartialDialogVisible] = useState(false);
  const [resetSeriesDialogVisible, setResetSeriesDialogVisible] = useState(false);

  const {
    category,
    phase,
    isRunning,
    isPaused,
    isActive,
    remainingMs,
    elapsedSec,
    progress,
    pomodoroNumber,
    pomodoroTotal,
    start,
    pause,
    selectCategory,
    finish,
    skipBreak,
    resetSeries,
  } = timer;

  const accent = category?.colorHex ?? colors.accent;
  const inBreak = phase ? isBreakPhase(phase) : false;

  const plannedSec = Math.round((timer.state?.plannedDurationMs ?? 0) / 1000);
  // Half of the interval is the floor: 5 of 50 minutes must not reach statistics.
  const minRecordSec = minimumRecordableSec(plannedSec, settings.partialThresholdSec);
  const pomodoroCounts = countsAsPomodoro(elapsedSec, plannedSec);
  const pomodoroThresholdSec = Math.ceil(plannedSec * POMODORO_COMPLETE_RATIO);
  // Only meaningful once at least one pomodoro is done or the series moved on.
  const canResetSeries = (timer.state?.completedInSeries ?? 0) > 0;

  // Photo brightness decides the text tone: light images get dark text instead
  // of unreadable white-on-white.
  const surface = resolveSurface(
    category?.backgroundImagePath ? category.backgroundLuminance : undefined,
    category?.overlayOpacity ?? 1
  );

  const handlePrimary = () => {
    if (isRunning) {
      pause();
      return;
    }
    start();
  };

  const primaryLabel = isRunning
    ? 'Пауза'
    : isPaused
      ? 'Продолжить'
      : inBreak
        ? 'Начать перерыв'
        : 'Старт';

  const handleFinish = () => {
    if (!isActive) {
      return;
    }
    tapFeedback(settings.hapticsEnabled);

    if (inBreak) {
      skipBreak();
      return;
    }

    if (elapsedSec < minRecordSec) {
      void finish(false);
      showToast(
        `Слишком короткая сессия — для записи нужно ${formatDuration(minRecordSec)}`
      );
      return;
    }

    setPartialDialogVisible(true);
  };

  const handleKeepPartial = () => {
    setPartialDialogVisible(false);
    void finish(true);
    showToast(
      pomodoroCounts
        ? 'Время записано, помидор засчитан'
        : 'Время записано, помидор не засчитан'
    );
  };

  const handleDiscard = () => {
    setPartialDialogVisible(false);
    void finish(false);
    showToast('Сессия сброшена');
  };

  const handleResetSeries = () => {
    setResetSeriesDialogVisible(false);
    resetSeries();
    showToast('Серия начата заново');
  };

  return (
    <View style={styles.root}>
      {category?.backgroundImagePath ? (
        <>
          <Image
            source={{ uri: category.backgroundImagePath }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={220}
            accessible={false}
          />
          <View
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: `rgba(0, 0, 0, ${surface.scrimOpacity})` },
            ]}
          />
        </>
      ) : null}

      <SafeAreaView edges={['top']} style={styles.safe}>
        <View style={styles.topBar}>
          {loading && categories.length === 0 ? null : categories.length > 0 ? (
            <CategoryChips
              categories={categories}
              selectedId={category?.id ?? null}
              disabled={isActive}
              onSelect={selectCategory}
              hapticsEnabled={settings.hapticsEnabled}
              background={surface.chipBackground}
              borderColor={surface.chipBorder}
              textColor={surface.chipText}
              activeTextColor={surface.chipTextActive}
            />
          ) : null}
        </View>

        {!loading && categories.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>Нет категорий</Text>
            <Text style={styles.emptyText}>
              Создайте категорию с длительностью фокуса и фоном — и таймер станет доступен.
            </Text>
            <Button
              label="Перейти в настройки"
              variant="secondary"
              onPress={() => router.push('/settings')}
            />
          </View>
        ) : (
          <>
            <View style={styles.center}>
              <Text style={[styles.phaseLabel, { color: accent }]}>
                {(phase ? PHASE_LABELS[phase] : 'Фокус').toUpperCase()}
              </Text>

              <ProgressRing progress={progress} color={accent} trackColor={surface.track}>
                <Text
                  style={[styles.clock, { color: surface.textPrimary }]}
                  accessibilityLabel={`Осталось ${formatClock(remainingMs / 1000)}`}>
                  {formatClock(remainingMs / 1000)}
                </Text>
                {isPaused ? (
                  <View
                    style={[
                      styles.pausedBadge,
                      {
                        backgroundColor: surface.badgeBackground,
                        borderColor: surface.badgeBorder,
                      },
                    ]}>
                    <Ionicons name="pause" size={11} color={surface.textPrimary} />
                    <Text style={[styles.pausedText, { color: surface.textSecondary }]}>
                      Пауза
                    </Text>
                  </View>
                ) : (
                  <Text style={[styles.ringCaption, { color: surface.textTertiary }]}>
                    {inBreak ? 'до конца перерыва' : 'до конца фокуса'}
                  </Text>
                )}
              </ProgressRing>

              <View style={styles.seriesRow}>
                <SeriesDots
                  total={pomodoroTotal}
                  completed={Math.max(0, Math.min(pomodoroNumber - 1, pomodoroTotal))}
                  color={accent}
                  activeIndex={inBreak ? null : Math.min(pomodoroNumber - 1, pomodoroTotal - 1)}
                  emptyColor={surface.hairlineStrong}
                />
                <Text style={[styles.seriesText, { color: surface.textSecondary }]}>
                  Помидор {pomodoroNumber} из {pomodoroTotal}
                </Text>
              </View>
            </View>

            <View style={styles.controls}>
              {isActive && elapsedSec > 0 && !inBreak ? (
                <Text style={[styles.elapsedText, { color: surface.textTertiary }]}>
                  отработано {formatDuration(elapsedSec)}
                </Text>
              ) : null}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={primaryLabel}
                onPress={handlePrimary}
                style={({ pressed }) => [
                  styles.primaryButton,
                  { backgroundColor: accent },
                  pressed && styles.pressed,
                ]}>
                <Ionicons
                  name={isRunning ? 'pause' : 'play'}
                  size={22}
                  color="#08080A"
                  style={isRunning ? undefined : styles.playIcon}
                />
                <Text style={styles.primaryLabel}>{primaryLabel}</Text>
              </Pressable>

              {isActive ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={inBreak ? 'Пропустить перерыв' : 'Завершить сессию'}
                  onPress={handleFinish}
                  hitSlop={8}
                  style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
                  <Text style={[styles.secondaryLabel, { color: surface.textSecondary }]}>
                    {inBreak ? 'Пропустить перерыв' : 'Завершить'}
                  </Text>
                </Pressable>
              ) : (
                <View style={styles.secondaryPlaceholder} />
              )}

              {canResetSeries ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Сбросить серию"
                  onPress={() => {
                    tapFeedback(settings.hapticsEnabled);
                    setResetSeriesDialogVisible(true);
                  }}
                  hitSlop={8}
                  style={({ pressed }) => [styles.resetSeriesButton, pressed && styles.pressed]}>
                  <Ionicons name="refresh" size={13} color={surface.textTertiary} />
                  <Text style={[styles.resetSeriesLabel, { color: surface.textTertiary }]}>
                    Сбросить серию
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </>
        )}
      </SafeAreaView>

      <ConfirmDialog
        visible={partialDialogVisible}
        title="Внести время в прогрессию?"
        message={
          pomodoroCounts
            ? `Прошло ${formatDuration(elapsedSec)} из ${formatDuration(
                plannedSec
              )}. Время запишется, и помидор засчитается в серию — отработано больше ${Math.round(
                POMODORO_COMPLETE_RATIO * 100
              )}%.`
            : `Прошло ${formatDuration(elapsedSec)} из ${formatDuration(
                plannedSec
              )}. Время запишется, но помидор не засчитается: для этого нужно отработать ${formatDuration(
                pomodoroThresholdSec
              )} (${Math.round(POMODORO_COMPLETE_RATIO * 100)}%).`
        }
        actions={[
          { label: 'Нет, сбросить', onPress: handleDiscard },
          {
            label: pomodoroCounts ? 'Засчитать помидор' : 'Записать время',
            variant: 'primary',
            tint: accent,
            onPress: handleKeepPartial,
          },
        ]}
        onDismiss={() => setPartialDialogVisible(false)}
      />

      <ConfirmDialog
        visible={resetSeriesDialogVisible}
        title="Начать серию заново?"
        message={
          isActive && elapsedSec > 0
            ? `Текущий помидор (${formatDuration(
                elapsedSec
              )}) не запишется в статистику, счётчик вернётся к первому помидору из ${pomodoroTotal}.`
            : `Счётчик вернётся к первому помидору из ${pomodoroTotal}. Уже закрытые помидоры останутся в истории.`
        }
        actions={[
          { label: 'Отмена', onPress: () => setResetSeriesDialogVisible(false) },
          {
            label: 'Сбросить серию',
            variant: 'primary',
            tint: accent,
            onPress: handleResetSeries,
          },
        ]}
        onDismiss={() => setResetSeriesDialogVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  safe: {
    flex: 1,
  },
  topBar: {
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.xl,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
  },
  phaseLabel: {
    ...typography.label,
    letterSpacing: 3,
  },
  clock: {
    fontSize: 62,
    lineHeight: 70,
    fontWeight: '200',
    letterSpacing: -2,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  ringCaption: {
    ...typography.caption,
    color: colors.textTertiary,
    marginTop: spacing.xs,
  },
  pausedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairlineStrong,
  },
  pausedText: {
    ...typography.label,
    fontSize: 10,
    color: colors.textSecondary,
  },
  seriesRow: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  seriesText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  controls: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
    gap: spacing.md,
    alignItems: 'center',
  },
  elapsedText: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    alignSelf: 'stretch',
    minHeight: 58,
    borderRadius: radius.pill,
  },
  playIcon: {
    marginLeft: 3,
  },
  primaryLabel: {
    ...typography.bodyStrong,
    fontSize: 17,
    color: '#08080A',
  },
  secondaryButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  secondaryLabel: {
    ...typography.body,
    color: colors.textSecondary,
  },
  resetSeriesButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  resetSeriesLabel: {
    ...typography.caption,
    fontSize: 12,
  },
  secondaryPlaceholder: {
    height: 36,
  },
  pressed: {
    opacity: 0.8,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  emptyTitle: {
    ...typography.sectionTitle,
    color: colors.textPrimary,
  },
  emptyText: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 320,
    marginBottom: spacing.sm,
  },
  hairline: {
    borderColor: withAlpha('#FFFFFF', 0.12),
  },
});
