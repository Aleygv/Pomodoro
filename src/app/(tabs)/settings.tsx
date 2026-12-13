import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { CategoryDot } from '@/components/CategoryDot';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Surface } from '@/components/Surface';
import { DATABASE_VERSION, countSessions } from '@/db';
import { useCategories } from '@/hooks/useCategories';
import { describeCategory } from '@/models/category';
import { colors, spacing, typography } from '@/theme';

export default function SettingsScreen() {
  const { categories, loading, error } = useCategories();
  const [sessionCount, setSessionCount] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    countSessions()
      .then((count) => {
        if (active) setSessionCount(count);
      })
      .catch(() => {
        if (active) setSessionCount(null);
      });
    return () => {
      active = false;
    };
  }, [categories.length]);

  return (
    <Screen>
      <ScreenHeader
        title="Настройки"
        subtitle="Категории, оформление и данные."
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        <Surface style={styles.card}>
          <Text style={styles.sectionTitle}>Хранилище</Text>
          <InfoRow label="Версия схемы" value={`v${DATABASE_VERSION}`} />
          <InfoRow
            label="Категорий"
            value={loading ? '…' : String(categories.length)}
          />
          <InfoRow
            label="Записей в истории"
            value={sessionCount === null ? '…' : String(sessionCount)}
          />
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </Surface>

        <Surface style={styles.card}>
          <Text style={styles.sectionTitle}>Категории</Text>
          {categories.length === 0 && !loading ? (
            <Text style={styles.mutedText}>
              Пока пусто. Управление категориями появится на следующем шаге.
            </Text>
          ) : (
            categories.map((category) => (
              <View key={category.id} style={styles.categoryRow}>
                <CategoryDot color={category.colorHex} size={10} />
                <View style={styles.categoryText}>
                  <Text style={styles.categoryName}>{category.name}</Text>
                  <Text style={styles.categoryPreset}>{describeCategory(category)}</Text>
                </View>
              </View>
            ))
          )}
        </Surface>
      </ScrollView>
    </Screen>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  card: {
    gap: spacing.sm,
  },
  sectionTitle: {
    ...typography.label,
    color: colors.textTertiary,
    marginBottom: spacing.xs,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  infoLabel: {
    ...typography.body,
    color: colors.textSecondary,
  },
  infoValue: {
    ...typography.bodyStrong,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  categoryText: {
    flex: 1,
    gap: 2,
  },
  categoryName: {
    ...typography.bodyStrong,
    color: colors.textPrimary,
  },
  categoryPreset: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  mutedText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  errorText: {
    ...typography.caption,
    color: colors.danger,
  },
});
