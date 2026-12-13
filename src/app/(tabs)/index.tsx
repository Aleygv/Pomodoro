import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CategoryDot } from '@/components/CategoryDot';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Surface } from '@/components/Surface';
import { useCategories } from '@/hooks/useCategories';
import { formatClock } from '@/lib/time';
import { describeCategory } from '@/models/category';
import { colors, spacing, typography } from '@/theme';

export default function TimerScreen() {
  const { categories, loading, error } = useCategories();
  const category = categories[0] ?? null;

  return (
    <Screen>
      <ScreenHeader
        title="Таймер"
        subtitle="Отсчёт, серия помидоров и фон выбранной категории."
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        <Surface style={styles.previewCard}>
          <Text style={styles.previewBadge}>Превью</Text>

          {loading ? (
            <ActivityIndicator color={colors.textSecondary} style={styles.loader} />
          ) : error ? (
            <Text style={styles.errorText}>{error}</Text>
          ) : category ? (
            <>
              <Text style={styles.clock}>{formatClock(category.workDurationSec)}</Text>
              <View style={styles.categoryRow}>
                <CategoryDot color={category.colorHex} size={12} />
                <Text style={styles.categoryName}>{category.name}</Text>
              </View>
              <Text style={styles.preset}>{describeCategory(category)}</Text>
            </>
          ) : (
            <Text style={styles.emptyText}>
              Категорий пока нет. Создайте первую в настройках.
            </Text>
          )}
        </Surface>

        <Surface style={styles.noteCard}>
          <Text style={styles.noteTitle}>Что появится дальше</Text>
          <Text style={styles.noteText}>
            Круговой прогресс, кнопки «Старт / Пауза» и «Завершить», учёт частичных сессий и
            уведомление на экране блокировки.
          </Text>
        </Surface>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  previewCard: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xxxl,
  },
  previewBadge: {
    ...typography.label,
    color: colors.textTertiary,
    marginBottom: spacing.sm,
  },
  loader: {
    marginVertical: spacing.xxl,
  },
  clock: {
    ...typography.displayTimer,
    color: colors.textPrimary,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  categoryName: {
    ...typography.bodyStrong,
    color: colors.textPrimary,
  },
  preset: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  emptyText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginVertical: spacing.xl,
  },
  errorText: {
    ...typography.body,
    color: colors.danger,
    textAlign: 'center',
    marginVertical: spacing.xl,
  },
  noteCard: {
    gap: spacing.xs,
    backgroundColor: colors.surfaceSunken,
  },
  noteTitle: {
    ...typography.bodyStrong,
    color: colors.textPrimary,
  },
  noteText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});
