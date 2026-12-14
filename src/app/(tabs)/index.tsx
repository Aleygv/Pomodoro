import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CategoryChips } from '@/components/CategoryChips';
import { CyberActionButton } from '@/components/cyber/CyberActionButton';
import { CyberGlow } from '@/components/cyber/CyberGlow';
import { EldenButton } from '@/components/elden/EldenButton';
import { EldenDivider } from '@/components/elden/EldenDivider';
import { EldenRingDecor } from '@/components/elden/EldenRingDecor';
import { ProgressRing } from '@/components/ProgressRing';
import { SeriesDots } from '@/components/SeriesDots';
import { HudDecor } from '@/components/progress/HudDecor';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { tapFeedback } from '@/lib/feedback';
import { formatClock, formatDuration } from '@/lib/time';
import {
  PHASE_LABELS,
  POMODORO_COMPLETE_RATIO,
  countsAsPomodoro,
  isBreakPhase,
  minimumRecordableSec,
} from '@/models/timer';
import { useCategories } from '@/store/categories';
import { useSettings } from '@/store/settings';
import { useTimer } from '@/store/timer';
import { useToast } from '@/store/toast';
import { radius, spacing, typography, withAlpha } from '@/theme';
import { resolveSurface } from '@/theme/contrast';
import type { Palette } from '@/theme/palettes';
import { useTheme, useThemedStyles } from '@/theme/ThemeProvider';

const RING_SIZE = 268;
/**
 * Horizontal room one HUD label needs outside the ring. Measured from the real
 * text bounds ("SYS.POMODORO" at 8 sp is ~79 dp wide), plus a breathing gap.
 */
const HUD_LABEL_WIDTH = 68;
const HUD_LABEL_GAP = 8;

export default function TimerScreen() {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const { width } = useWindowDimensions();
  // A 375 dp phone cannot fit the full ring plus its HUD labels, so the ring
  // shrinks to whatever the screen allows instead of spilling over the labels.
  const ringSize = Math.round(
    Math.min(RING_SIZE, width - (HUD_LABEL_WIDTH + HUD_LABEL_GAP) * 2)
  );
  const timerFontSize = Math.round(theme.timerFontSize * (ringSize / RING_SIZE));
  const timerLineHeight = Math.round(theme.timerLineHeight * (ringSize / RING_SIZE));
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

  const accent = category?.colorHex ?? theme.accent;
  const inBreak = phase ? isBreakPhase(phase) : false;
  // Themes may decouple telemetry colour (the ring) from the action colour, as
  // the Cyberpunk reference art does: crimson arc, amber button.
  const actionColor = theme.actionAccent ?? accent;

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
      showToast(`Слишком короткая сессия — для записи нужно ${formatDuration(minRecordSec)}`);
      return;
    }

    setPartialDialogVisible(true);
  };

  const handleKeepPartial = () => {
    setPartialDialogVisible(false);
    void finish(true);
    showToast(
      pomodoroCounts ? 'Время записано, помидор засчитан' : 'Время записано, помидор не засчитан'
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

      {/* Theme backdrop: soft accent glows behind the timer. */}
      {(theme.hud || theme.ornate) && !category?.backgroundImagePath ? (
        <CyberGlow
          color={theme.accent}
          size={ringSize * (theme.ornate ? 2.4 : 2.1)}
          intensity={theme.ornate ? 0.34 : 0.5}
          duration={theme.ornate ? 5200 : 4600}
        />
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
              {theme.hud ? (
                <View style={styles.phaseBadgeWrap} pointerEvents="none">
                  <View style={[styles.phaseTick, { backgroundColor: theme.accentSecondary }]} />
                  <View
                    style={[
                      styles.phaseBadge,
                      {
                        borderColor: theme.accentSecondary,
                        backgroundColor: theme.surfaceSunken,
                      },
                    ]}>
                    <Text style={[styles.phaseLabel, styles.phaseLabelHud, { color: accent }]}>
                      {(phase ? PHASE_LABELS[phase] : 'Фокус').toUpperCase()}
                    </Text>
                  </View>
                  <View style={[styles.phaseTick, { backgroundColor: theme.accent }]} />
                </View>
              ) : theme.ornate ? (
                <View style={styles.phaseOrnateWrap}>
                  <EldenDivider label={(phase ? PHASE_LABELS[phase] : 'Фокус').toUpperCase()} />
                </View>
              ) : (
                <Text style={[styles.phaseLabel, { color: accent }]}>
                  {(phase ? PHASE_LABELS[phase] : 'Фокус').toUpperCase()}
                </Text>
              )}

              <View style={[styles.ringArea, { height: ringSize + 44 }]}>
                {theme.hud ? (
                  <HudDecor
                    leftLabel="SYS.POMODORO"
                    rightLabel={`TIMER_0${pomodoroNumber}`}
                    ringSize={ringSize}
                    accent={accent}
                  />
                ) : null}
                {theme.ornate ? <EldenRingDecor ringSize={ringSize + 14} color={theme.accent} /> : null}
                <ProgressRing
                  progress={progress}
                  color={accent}
                  size={ringSize}
                  trackColor={surface.track}
                  glow={theme.glowOpacity > 0}
                  glowColor={theme.glow}
                  tipColor={theme.hud ? theme.accentSecondary : undefined}
                  tickCount={theme.hud ? 60 : 0}
                  tickColor={theme.accentTertiary}>
                  <Text
                    style={[
                      styles.clock,
                      !theme.ornate && styles.clockTabular,
                      {
                        color: surface.textPrimary,
                        fontFamily: theme.timerFont,
                        fontWeight: theme.timerWeight,
                        letterSpacing: theme.timerLetterSpacing,
                        fontSize: timerFontSize,
                        lineHeight: timerLineHeight,
                      },
                      theme.hud && styles.clockGlow,
                    ]}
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
              </View>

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

              {theme.hud ? (
                <CyberActionButton
                  label={primaryLabel}
                  onPress={handlePrimary}
                  icon={isRunning ? 'pause' : 'play'}
                  fill={actionColor}
                  textColor={theme.textInverse}
                  compactIcon={isRunning}
                  subLabel={isRunning ? 'SYS_HOLD // 02' : 'SYS_ACTIVATE // 01'}
                />
              ) : theme.ornate ? (
                <EldenButton
                  label={primaryLabel}
                  onPress={handlePrimary}
                  icon={isRunning ? 'pause' : 'play'}
                  compactIcon={isRunning}
                  accessibilityLabel={primaryLabel}
                />
              ) : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={primaryLabel}
                  onPress={handlePrimary}
                  style={({ pressed }) => [
                    styles.primaryButton,
                    { backgroundColor: actionColor },
                    pressed && styles.pressed,
                  ]}>
                  <Ionicons
                    name={isRunning ? 'pause' : 'play'}
                    size={22}
                    color={theme.textInverse}
                    style={isRunning ? undefined : styles.playIcon}
                  />
                  <Text style={[styles.primaryLabel, { color: theme.textInverse }]}>
                    {primaryLabel}
                  </Text>
                </Pressable>
              )}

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

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: colors.background,
    },
    safe: {
      flex: 1,
    },
    topBar: {
      // Matches ScreenHeader's paddingTop so the category chips sit on the same
      // line as the titles of the other tabs instead of riding higher.
      paddingTop: spacing.lg,
      paddingHorizontal: spacing.xl,
    },
    center: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.xl,
    },
    phaseBadgeWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    phaseBadge: {
      paddingHorizontal: spacing.lg,
      paddingVertical: 5,
      borderWidth: StyleSheet.hairlineWidth,
      borderRadius: 2,
    },
    phaseTick: {
      width: 14,
      height: 2,
      opacity: 0.85,
    },
    phaseOrnateWrap: {
      width: '72%',
      alignSelf: 'center',
    },
    phaseLabel: {
      ...typography.label,
      letterSpacing: 3,
    },
    phaseLabelHud: {
      letterSpacing: 5,
      fontSize: 13,
    },
    ringArea: {
      width: '100%',
      alignItems: 'center',
      justifyContent: 'center',
    },
    clock: {},
    clockTabular: {
      fontVariant: ['tabular-nums'],
    },
    clockGlow: {
      textShadowColor: 'rgba(255, 255, 255, 0.55)',
      textShadowRadius: 14,
      textShadowOffset: { width: 0, height: 0 },
    },
    ringCaption: {
      ...typography.caption,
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
      borderWidth: StyleSheet.hairlineWidth,
    },
    pausedText: {
      ...typography.label,
      fontSize: 10,
    },
    seriesRow: {
      alignItems: 'center',
      gap: spacing.sm,
    },
    seriesText: {
      ...typography.caption,
    },
    controls: {
      paddingHorizontal: spacing.xl,
      paddingBottom: spacing.xl,
      gap: spacing.md,
      alignItems: 'center',
    },
    elapsedText: {
      ...typography.caption,
    },
    primaryButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      alignSelf: 'stretch',
      minHeight: 58,
      borderRadius: colors.chamfer > 0 ? colors.buttonRadius : radius.pill,
      ...(colors.glowOpacity > 0
        ? {
            borderWidth: 1,
            borderColor: withAlpha(colors.textPrimary, 0.35),
            shadowColor: colors.glow,
            shadowOpacity: colors.glowOpacity,
            shadowRadius: 18,
            shadowOffset: { width: 0, height: 0 },
            elevation: 8,
          }
        : {}),
    },
    playIcon: {
      marginLeft: 3,
    },
    primaryLabel: {
      ...typography.bodyStrong,
      fontSize: 17,
    },
    secondaryButton: {
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.lg,
    },
    secondaryLabel: {
      ...typography.body,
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
