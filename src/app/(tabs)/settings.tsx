import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CategoryCard } from '@/components/CategoryCard';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { StepperField } from '@/components/ui/StepperField';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { useSessionCount } from '@/hooks/useSessionCount';
import { exportBackup, pickBackupText, restoreBackup } from '@/lib/backup';
import { POMODORO_COMPLETE_RATIO } from '@/models/timer';
import { tapFeedback } from '@/lib/feedback';
import { pluralize } from '@/lib/time';
import { useCategories } from '@/store/categories';
import { useSettings } from '@/store/settings';
import { useToast } from '@/store/toast';
import { colors, radius, spacing, typography } from '@/theme';

type DialogState =
  | { kind: 'none' }
  | { kind: 'confirm-import' }
  | { kind: 'error'; title: string; message: string };

export default function SettingsScreen() {
  const { categories, loading, error, refresh: refreshCategories } = useCategories();
  const { settings, update, reload: reloadSettings } = useSettings();
  const { showToast } = useToast();
  const { count: sessionCount, loading: sessionCountLoading } = useSessionCount();

  const [busy, setBusy] = useState<'export' | 'import' | null>(null);
  const [dialog, setDialog] = useState<DialogState>({ kind: 'none' });

  const openCategory = (id: string) => {
    tapFeedback(settings.hapticsEnabled);
    router.push({ pathname: '/category/[id]', params: { id } });
  };

  const handleExport = async () => {
    tapFeedback(settings.hapticsEnabled);
    setBusy('export');
    try {
      const result = await exportBackup();
      if (result.ok) {
        showToast(`Резервная копия сохранена: ${result.filename}`);
      } else {
        setDialog({ kind: 'error', title: 'Не удалось экспортировать', message: result.error });
      }
    } finally {
      setBusy(null);
    }
  };

  const performImport = async () => {
    setDialog({ kind: 'none' });
    setBusy('import');
    try {
      const text = await pickBackupText();
      if (text === null) {
        return;
      }

      const result = await restoreBackup(text);
      if (!result.ok) {
        setDialog({ kind: 'error', title: 'Импорт не выполнен', message: result.error });
        return;
      }

      await Promise.all([refreshCategories(), reloadSettings()]);
      showToast(
        `Импортировано: ${result.categories} ${pluralize(result.categories, [
          'категория',
          'категории',
          'категорий',
        ])}, ${result.sessions} ${pluralize(result.sessions, ['сессия', 'сессии', 'сессий'])}`
      );
    } catch (cause) {
      setDialog({
        kind: 'error',
        title: 'Импорт не выполнен',
        message: cause instanceof Error ? cause.message : 'Не удалось прочитать файл',
      });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Screen>
      <ScreenHeader title="Настройки" subtitle="Категории, звук и данные." />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        <View>
          <SectionHeader
            title="Категории"
            action={
              <AddButton
                onPress={() => {
                  tapFeedback(settings.hapticsEnabled);
                  router.push({ pathname: '/category/[id]', params: { id: 'new' } });
                }}
              />
            }
          />

          <View style={styles.categoryList}>
            {loading && categories.length === 0 ? (
              <Text style={styles.mutedText}>Загрузка…</Text>
            ) : error ? (
              <Text style={styles.errorText}>{error}</Text>
            ) : categories.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyTitle}>Пока нет категорий</Text>
                <Text style={styles.mutedText}>
                  Создайте первую категорию, чтобы настроить длительность фокуса и фон таймера.
                </Text>
              </View>
            ) : (
              categories.map((category) => (
                <CategoryCard
                  key={category.id}
                  category={category}
                  onPress={() => openCategory(category.id)}
                />
              ))
            )}
          </View>
        </View>

        <View>
          <SectionHeader title="Поведение" />
          <View style={styles.panel}>
            <SwitchRow
              label="Звук по завершении"
              helper="Сигнал в конце рабочего интервала и перерыва"
              value={settings.soundEnabled}
              onValueChange={(value) => void update({ soundEnabled: value })}
              hapticsEnabled={settings.hapticsEnabled}
            />
            <View style={styles.divider} />
            <SwitchRow
              label="Вибрация"
              helper="Отклик на кнопки и завершение интервала"
              value={settings.hapticsEnabled}
              onValueChange={(value) => void update({ hapticsEnabled: value })}
              hapticsEnabled={settings.hapticsEnabled}
            />
            <View style={styles.divider} />
            <StepperField
              label="Минимум для записи"
              helper="Абсолютный минимум. Но запись всё равно требует не меньше половины интервала"
              value={Math.round(settings.partialThresholdSec / 60)}
              min={1}
              max={10}
              step={1}
              unit="мин"
              onChange={(value) => void update({ partialThresholdSec: value * 60 })}
              hapticsEnabled={settings.hapticsEnabled}
            />
            <View style={styles.divider} />
            <View style={styles.rulesBlock}>
              <Text style={styles.rulesTitle}>Правила досрочного завершения</Text>
              <Text style={styles.rulesText}>
                Меньше половины интервала — время не записывается. От половины до{' '}
                {Math.round(POMODORO_COMPLETE_RATIO * 100)}% — время в статистику попадёт, но
                помидор в серии не засчитается. От {Math.round(POMODORO_COMPLETE_RATIO * 100)}% —
                помидор засчитывается, как при полном прохождении.
              </Text>
            </View>
          </View>
        </View>

        <View>
          <SectionHeader title="Данные" />
          <View style={styles.panel}>
            <DataAction
              icon="arrow-up-circle-outline"
              title="Экспорт данных (JSON)"
              subtitle={
                busy === 'export'
                  ? 'Сохраняем…'
                  : 'Все категории и история сессий в одном файле'
              }
              disabled={busy !== null}
              onPress={() => void handleExport()}
            />

            <View style={styles.divider} />

            <DataAction
              icon="arrow-down-circle-outline"
              title="Импорт данных (JSON)"
              subtitle={
                busy === 'import' ? 'Читаем файл…' : 'Заменит текущие категории и историю'
              }
              disabled={busy !== null}
              onPress={() => {
                tapFeedback(settings.hapticsEnabled);
                setDialog({ kind: 'confirm-import' });
              }}
            />
          </View>
        </View>

        <View style={styles.about}>
          <Text style={styles.aboutTitle}>Pomodoro OLED</Text>
          <Text style={styles.mutedText}>
            Версия {Constants.expoConfig?.version ?? '1.0.0'} · данные хранятся только на устройстве
          </Text>
          <Text style={styles.mutedText}>
            {sessionCountLoading
              ? 'История загружается…'
              : `${sessionCount} ${pluralize(sessionCount, ['сессия', 'сессии', 'сессий'])} в истории`}
          </Text>
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={dialog.kind === 'confirm-import'}
        title="Импортировать данные?"
        message="Текущие категории, история сессий и настройки будут полностью заменены содержимым файла. Отменить это действие нельзя."
        actions={[
          { label: 'Отмена', onPress: () => setDialog({ kind: 'none' }) },
          {
            label: 'Выбрать файл',
            variant: 'primary',
            onPress: () => void performImport(),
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
    </Screen>
  );
}

function AddButton({ onPress }: { onPress: () => void }) {
  return (
    <View style={styles.addButtonWrap}>
      <Ionicons name="add" size={16} color={colors.textPrimary} />
      <Text
        accessibilityRole="button"
        accessibilityLabel="Добавить категорию"
        onPress={onPress}
        style={styles.addButtonLabel}>
        Добавить
      </Text>
    </View>
  );
}

function DataAction({
  icon,
  title,
  subtitle,
  onPress,
  disabled,
}: {
  icon: 'arrow-up-circle-outline' | 'arrow-down-circle-outline';
  title: string;
  subtitle: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.actionRow, pressed && !disabled && styles.pressed]}>
      <Ionicons name={icon} size={22} color={disabled ? colors.textTertiary : colors.textPrimary} />
      <View style={styles.actionText}>
        <Text style={[styles.actionTitle, disabled && { color: colors.textTertiary }]}>{title}</Text>
        <Text style={styles.mutedText}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    gap: spacing.xxl,
    paddingBottom: spacing.xxxl,
  },
  categoryList: {
    gap: spacing.sm,
  },
  panel: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    padding: spacing.lg,
    gap: spacing.md,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.hairline,
  },
  addButtonWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairlineStrong,
  },
  addButtonLabel: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 52,
  },
  pressed: {
    opacity: 0.7,
  },
  actionText: {
    flex: 1,
    gap: 2,
  },
  actionTitle: {
    ...typography.body,
    color: colors.textPrimary,
  },
  emptyState: {
    gap: spacing.xs,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderStyle: 'dashed',
    borderColor: colors.hairlineStrong,
  },
  emptyTitle: {
    ...typography.bodyStrong,
    color: colors.textPrimary,
  },
  mutedText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  errorText: {
    ...typography.caption,
    color: colors.danger,
  },
  rulesBlock: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSunken,
  },
  rulesTitle: {
    ...typography.label,
    color: colors.textTertiary,
  },
  rulesText: {
    ...typography.caption,
    lineHeight: 19,
    color: colors.textSecondary,
  },
  about: {
    gap: spacing.xs,
    paddingTop: spacing.md,
  },
  aboutTitle: {
    ...typography.bodyStrong,
    color: colors.textPrimary,
  },
});