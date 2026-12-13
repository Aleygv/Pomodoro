import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { CategoryCard } from '@/components/CategoryCard';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { StepperField } from '@/components/ui/StepperField';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { tapFeedback } from '@/lib/feedback';
import { pluralize } from '@/lib/time';
import { useCategories } from '@/store/categories';
import { useSessionCount } from '@/hooks/useSessionCount';
import { useSettings } from '@/store/settings';
import { colors, radius, spacing, typography } from '@/theme';

export default function SettingsScreen() {
  const { categories, loading, error } = useCategories();
  const { settings, update } = useSettings();
  const { count: sessionCount, loading: sessionCountLoading } = useSessionCount();

  const openCategory = (id: string) => {
    tapFeedback(settings.hapticsEnabled);
    router.push({ pathname: '/category/[id]', params: { id } });
  };

  return (
    <Screen>
      <ScreenHeader title="Настройки" subtitle="Категории, звук и учёт сессий." />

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
              helper="Более короткая сессия не попадёт в статистику"
              value={Math.round(settings.partialThresholdSec / 60)}
              min={1}
              max={10}
              step={1}
              unit="мин"
              onChange={(value) => void update({ partialThresholdSec: value * 60 })}
              hapticsEnabled={settings.hapticsEnabled}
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
  about: {
    gap: spacing.xs,
    paddingTop: spacing.md,
  },
  aboutTitle: {
    ...typography.bodyStrong,
    color: colors.textPrimary,
  },
});
