import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';import { useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DatePickerSheet } from '@/components/progress/DatePickerSheet';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { StepperField } from '@/components/ui/StepperField';
import { TextField } from '@/components/ui/TextField';
import { completeGoal, deleteGoal, insertGoal, reopenGoal, updateGoal } from '@/db/repositories/goals';
import { useGoals } from '@/hooks/useGoals';
import { addDays, formatDayTitleWithYear, toDateKey } from '@/lib/date';
import { successFeedback, tapFeedback, warningFeedback } from '@/lib/feedback';
import { goBack } from '@/lib/navigation';import { formatDuration } from '@/lib/time';
import {
  GOAL_LIMITS,
  createGoal,
  defaultDeadlineKey,
  hasGoalInputErrors,
  validateGoalInput,
  type GoalInput,
  type GoalInputErrors,
} from '@/models/goal';
import { useCategories } from '@/store/categories';
import { useSettings } from '@/store/settings';
import { useToast } from '@/store/toast';
import { radius, spacing, typography, withAlpha } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useTheme, useThemedStyles } from '@/theme/ThemeProvider';

type DialogState =
  | { kind: 'none' }
  | { kind: 'delete' }
  | { kind: 'close' }
  | { kind: 'error'; title: string; message: string };

const DEADLINE_PRESETS = [
  { label: 'Через неделю', days: 7 },
  { label: '2 недели', days: 14 },
  { label: 'Месяц', days: 30 },
  { label: '3 месяца', days: 90 },
] as const;

const HOUR_PRESETS = [10, 25, 50, 100] as const;

export default function GoalFormScreen() {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = !id || id === 'new';

  const { categories } = useCategories();
  const { active, completed } = useGoals();
  const { settings } = useSettings();
  const { showToast } = useToast();
  const insets = useSafeAreaInsets();

  const existing = useMemo(
    () => (isNew ? null : [...active, ...completed].find((goal) => goal.id === id) ?? null),
    [active, completed, id, isNew]
  );

  const [title, setTitle] = useState(existing?.title ?? '');
  const [categoryId, setCategoryId] = useState<string | null>(
    existing?.categoryId ?? categories[0]?.id ?? null
  );
  const [targetHours, setTargetHours] = useState(
    existing ? Math.round(existing.targetSec / 3600) : 25
  );
  const [deadlineKey, setDeadlineKey] = useState(existing?.deadlineKey ?? defaultDeadlineKey());
  const [errors, setErrors] = useState<GoalInputErrors>({});
  const [saving, setSaving] = useState(false);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [dialog, setDialog] = useState<DialogState>({ kind: 'none' });

  /**
   * Goals are loaded asynchronously, so `existing` is null on the first render
   * of a cold start. Fill the form once the goal actually arrives — but never
   * overwrite what the user has already typed.
   */
  const hydratedRef = useRef(isNew);
  useEffect(() => {
    if (hydratedRef.current || !existing) {
      return;
    }
    hydratedRef.current = true;
    setTitle(existing.title);
    setCategoryId(existing.categoryId);
    setTargetHours(Math.round(existing.targetSec / 3600));
    setDeadlineKey(existing.deadlineKey);
  }, [existing]);

  // Same for a brand-new goal: preselect the first category once it is loaded.
  const effectiveCategoryId = categoryId ?? categories[0]?.id ?? null;

  const isCompleted = existing?.status === 'completed';
  const progressSec = existing?.progressSec ?? 0;
  const reached = existing ? progressSec >= existing.targetSec : false;

  const input: GoalInput = { title, categoryId: effectiveCategoryId, targetHours, deadlineKey };

  const handleSave = async () => {
    const nextErrors = validateGoalInput(input);
    if (hasGoalInputErrors(nextErrors)) {
      setErrors(nextErrors);
      warningFeedback(settings.hapticsEnabled);
      return;
    }

    const category = categories.find((item) => item.id === effectiveCategoryId);
    if (!category) {
      setErrors({ categoryId: 'Выберите категорию' });
      return;
    }

    try {
      setSaving(true);

      if (existing) {
        await updateGoal({
          id: existing.id,
          title: title.trim(),
          categoryId: category.id,
          categoryName: category.name,
          categoryColorHex: category.colorHex,
          targetSec: Math.round(targetHours * 3600),
          deadlineKey,
          createdAt: existing.createdAt,
          completedAt: existing.completedAt,
          status: existing.status,
        });
      } else {
        await insertGoal(createGoal(input, category));
      }

      successFeedback(settings.hapticsEnabled);
      goBack('/goals');
    } catch (error) {
      setDialog({
        kind: 'error',
        title: 'Не удалось сохранить',
        message: error instanceof Error ? error.message : 'Повторите попытку.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCloseGoal = async () => {
    if (!existing) return;
    try {
      await completeGoal(existing.id);
      showToast('Цель закрыта и добавлена в «Пройдено»');
      setDialog({ kind: 'none' });
      goBack('/goals');
    } catch (error) {
      setDialog({
        kind: 'error',
        title: 'Не удалось закрыть цель',
        message: error instanceof Error ? error.message : 'Повторите попытку.',
      });
    }
  };

  const handleReopen = async () => {
    if (!existing) return;
    try {
      await reopenGoal(existing.id);
      showToast('Цель снова активна');
      goBack('/goals');
    } catch (error) {
      setDialog({
        kind: 'error',
        title: 'Не удалось вернуть цель',
        message: error instanceof Error ? error.message : 'Повторите попытку.',
      });
    }
  };

  const handleDelete = async () => {
    if (!existing) return;
    try {
      await deleteGoal(existing.id);
      showToast('Цель удалена');
      setDialog({ kind: 'none' });
      goBack('/goals');
    } catch (error) {
      setDialog({
        kind: 'error',
        title: 'Не удалось удалить',
        message: error instanceof Error ? error.message : 'Повторите попытку.',
      });
    }
  };

  const setDeadlineIn = (days: number) => {
    tapFeedback(settings.hapticsEnabled);
    setDeadlineKey(toDateKey(addDays(new Date(), days)));
    setErrors((current) => ({ ...current, deadlineKey: undefined }));
  };

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Закрыть"
          onPress={() => goBack('/goals')}
          hitSlop={8}
          style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}>
          <Ionicons name="close" size={22} color={theme.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>{isNew ? 'Новая цель' : 'Цель'}</Text>
        <View style={styles.headerButton} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={insets.top + 44}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxxl }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {existing ? (
            <View style={styles.progressCard}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressLabel}>
                  {isCompleted ? 'Цель закрыта' : 'Прогресс'}
                </Text>
                <Text style={styles.progressValue}>
                  {formatDuration(progressSec)} / {formatDuration(existing.targetSec)}
                </Text>
              </View>
              <View style={styles.track}>
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${Math.max(2, Math.round(existing.ratio * 100))}%`,
                      backgroundColor: isCompleted ? theme.success : existing.categoryColorHex,
                    },
                  ]}
                />
              </View>
              {!isCompleted ? (
                <Text style={styles.progressHint}>
                  {reached
                    ? 'Цель достигнута — можно закрыть её.'
                    : `Осталось ${formatDuration(existing.remainingSec)} · ${
                        existing.daysLeft >= 0
                          ? `${existing.daysLeft} дн. до срока`
                          : `просрочена на ${Math.abs(existing.daysLeft)} дн.`
                      }`}
                </Text>
              ) : null}
            </View>
          ) : null}

          <View>
            <SectionHeader title="Цель" />
            <View style={styles.panel}>
              <TextField
                label="Название"
                value={title}
                onChangeText={(value) => {
                  setTitle(value);
                  setErrors((current) => ({ ...current, title: undefined }));
                }}
                placeholder="Например, 50 часов практики"
                maxLength={GOAL_LIMITS.titleMaxLength}
                error={errors.title}
                returnKeyType="done"
              />
            </View>
          </View>

          <View>
            <SectionHeader title="Категория" />
            <View style={styles.panel}>
              {categories.length === 0 ? (
                <Text style={styles.mutedText}>
                  Сначала создайте категорию в настройках — цель считается по её сессиям.
                </Text>
              ) : (
                categories.map((category) => {
                  const isSelected = category.id === effectiveCategoryId;
                  return (
                    <Pressable
                      key={category.id}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={`Категория ${category.name}`}
                      onPress={() => {
                        tapFeedback(settings.hapticsEnabled);
                        setCategoryId(category.id);
                        setErrors((current) => ({ ...current, categoryId: undefined }));
                      }}
                      style={({ pressed }) => [
                        styles.categoryRow,
                        isSelected && styles.categoryRowActive,
                        pressed && styles.pressed,
                      ]}>
                      <View style={[styles.dot, { backgroundColor: category.colorHex }]} />
                      <Text style={styles.categoryName} numberOfLines={1}>
                        {category.name}
                      </Text>
                      {isSelected ? (
                        <Ionicons name="checkmark" size={18} color={theme.textPrimary} />
                      ) : null}
                    </Pressable>
                  );
                })
              )}
              {errors.categoryId ? (
                <Text style={styles.errorText}>{errors.categoryId}</Text>
              ) : null}
            </View>
          </View>

          <View>
            <SectionHeader title="Сколько часов" />
            <View style={styles.panel}>
              <StepperField
                label="Целевое время"
                value={targetHours}
                min={GOAL_LIMITS.targetHours.min}
                max={GOAL_LIMITS.targetHours.max}
                step={5}
                unit="ч"
                onChange={(value) => {
                  setTargetHours(value);
                  setErrors((current) => ({ ...current, targetHours: undefined }));
                }}
                error={errors.targetHours}
                hapticsEnabled={settings.hapticsEnabled}
              />
              <View style={styles.presetRow}>
                {HOUR_PRESETS.map((hours) => (
                  <Pressable
                    key={hours}
                    accessibilityRole="button"
                    accessibilityLabel={`${hours} часов`}
                    onPress={() => {
                      tapFeedback(settings.hapticsEnabled);
                      setTargetHours(hours);
                    }}
                    style={({ pressed }) => [
                      styles.preset,
                      hours === targetHours && styles.presetActive,
                      pressed && styles.pressed,
                    ]}>
                    <Text
                      style={[styles.presetLabel, hours === targetHours && styles.presetLabelActive]}>
                      {hours} ч
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>

          <View>
            <SectionHeader title="Срок" />
            <View style={styles.panel}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Выбрать дату"
                onPress={() => {
                  tapFeedback(settings.hapticsEnabled);
                  setPickerVisible(true);
                }}
                style={({ pressed }) => [styles.deadlineRow, pressed && styles.pressed]}>
                <Ionicons name="calendar-outline" size={20} color={theme.textPrimary} />
                <View style={styles.deadlineText}>
                  <Text style={styles.deadlineValue}>{formatDayTitleWithYear(deadlineKey)}</Text>
                  <Text style={styles.mutedText}>Нажмите, чтобы изменить</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={theme.textTertiary} />
              </Pressable>

              <View style={styles.presetRow}>
                {DEADLINE_PRESETS.map((preset) => {
                  const presetKey = toDateKey(addDays(new Date(), preset.days));
                  const isActive = presetKey === deadlineKey;
                  return (
                    <Pressable
                      key={preset.days}
                      accessibilityRole="button"
                      accessibilityLabel={preset.label}
                      onPress={() => setDeadlineIn(preset.days)}
                      style={({ pressed }) => [
                        styles.preset,
                        isActive && styles.presetActive,
                        pressed && styles.pressed,
                      ]}>
                      <Text style={[styles.presetLabel, isActive && styles.presetLabelActive]}>
                        {preset.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {errors.deadlineKey ? (
                <Text style={styles.errorText}>{errors.deadlineKey}</Text>
              ) : null}
            </View>
          </View>

          <Button
            label={saving ? 'Сохранение…' : 'Сохранить'}
            variant="primary"
            tint={existing?.categoryColorHex ?? theme.accent}
            onPress={() => void handleSave()}
            disabled={saving}
            hapticsEnabled={settings.hapticsEnabled}
          />

          {existing && !isCompleted ? (
            <Button
              label={reached ? 'Закрыть цель' : 'Закрыть досрочно'}
              variant="secondary"
              onPress={() => setDialog({ kind: 'close' })}
              hapticsEnabled={settings.hapticsEnabled}
            />
          ) : null}

          {existing && isCompleted ? (
            <Button
              label="Вернуть в активные"
              variant="secondary"
              onPress={() => void handleReopen()}
              hapticsEnabled={settings.hapticsEnabled}
            />
          ) : null}

          {existing ? (
            <Button
              label="Удалить цель"
              variant="danger"
              onPress={() => setDialog({ kind: 'delete' })}
              hapticsEnabled={settings.hapticsEnabled}
            />
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>

      <DatePickerSheet
        visible={pickerVisible}
        value={deadlineKey}
        onSelect={setDeadlineKey}
        onClose={() => setPickerVisible(false)}
      />

      <ConfirmDialog
        visible={dialog.kind === 'delete'}
        title="Удалить цель?"
        message={`«${existing?.title ?? ''}» будет удалена. История сессий останется в прогрессе.`}
        actions={[
          { label: 'Отмена', onPress: () => setDialog({ kind: 'none' }) },
          { label: 'Удалить', variant: 'danger', onPress: () => void handleDelete() },
        ]}
        onDismiss={() => setDialog({ kind: 'none' })}
      />

      <ConfirmDialog
        visible={dialog.kind === 'close'}
        title="Закрыть цель?"
        message={
          reached
            ? 'Цель достигнута. Она переместится в раздел «Пройдено».'
            : `Выполнено ${Math.round((existing?.ratio ?? 0) * 100)}% от цели. Всё равно закрыть?`
        }
        actions={[
          { label: 'Отмена', onPress: () => setDialog({ kind: 'none' }) },
          {
            label: reached ? 'Закрыть' : 'Закрыть досрочно',
            variant: 'primary',
            onPress: () => void handleCloseGoal(),
          },
        ]}
        onDismiss={() => setDialog({ kind: 'none' })}
      />

      <ConfirmDialog
        visible={dialog.kind === 'error'}
        title={dialog.kind === 'error' ? dialog.title : ''}
        message={dialog.kind === 'error' ? dialog.message : undefined}
        actions={[{ label: 'Понятно', onPress: () => setDialog({ kind: 'none' }) }]}
        onDismiss={() => setDialog({ kind: 'none' })}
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
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.hairline,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.65,
  },
  headerTitle: {
    ...typography.sectionTitle,
    color: colors.textPrimary,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    gap: spacing.xxl,
  },
  panel: {
    backgroundColor: colors.surface,
    borderRadius: colors.hud ? colors.cardRadius : radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  progressCard: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: colors.hud ? colors.cardRadius : radius.lg,
    backgroundColor: colors.surfaceSunken,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  progressLabel: {
    ...typography.label,
    color: colors.textTertiary,
  },
  progressValue: {
    ...typography.bodyStrong,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: withAlpha('#FFFFFF', 0.07),
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 3,
  },
  progressHint: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 46,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'transparent',
  },
  categoryRowActive: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.hairlineStrong,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  categoryName: {
    ...typography.body,
    color: colors.textPrimary,
    flex: 1,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  preset: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairlineStrong,
    backgroundColor: colors.surfaceSunken,
  },
  presetActive: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.textSecondary,
  },
  presetLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  presetLabelActive: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  deadlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 52,
  },
  deadlineText: {
    flex: 1,
    gap: 2,
  },
  deadlineValue: {
    ...typography.body,
    color: colors.textPrimary,
  },
  mutedText: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  errorText: {
    ...typography.caption,
    color: colors.danger,
  },
});
