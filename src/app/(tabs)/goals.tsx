import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { GoalCard } from '@/components/GoalCard';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { tapFeedback } from '@/lib/feedback';
import { useGoals } from '@/hooks/useGoals';
import { useSettings } from '@/store/settings';
import { radius, spacing, typography } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useTheme, useThemedStyles } from '@/theme/ThemeProvider';

export default function GoalsScreen() {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const { settings } = useSettings();
  const { active, completed, loading, error } = useGoals();

  const openGoal = (id: string) => {
    tapFeedback(settings.hapticsEnabled);
    router.push({ pathname: '/goal/[id]', params: { id } });
  };

  const addGoal = () => {
    tapFeedback(settings.hapticsEnabled);
    router.push({ pathname: '/goal/[id]', params: { id: 'new' } });
  };

  return (
    <Screen>
      <ScreenHeader
        title="Цели"
        subtitle="Сколько часов фокуса набрать по категории."
        accessory={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Добавить цель"
            onPress={addGoal}
            style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}>
            <Ionicons name="add" size={18} color={theme.textPrimary} />
          </Pressable>
        }
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <View>
          <SectionHeader title="Активные" />
          {loading && active.length === 0 ? (
            <Text style={styles.mutedText}>Загрузка…</Text>
          ) : active.length === 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Создать первую цель"
              onPress={addGoal}
              style={({ pressed }) => [styles.emptyCard, pressed && styles.pressed]}>
              <Ionicons name="flag-outline" size={22} color={theme.textTertiary} />
              <Text style={styles.emptyTitle}>Целей пока нет</Text>
              <Text style={styles.mutedText}>
                Поставьте цель вроде «50 часов по программированию до конца месяца» — прогресс
                будет считаться по сессиям этой категории.
              </Text>
            </Pressable>
          ) : (
            <View style={styles.list}>
              {active.map((goal) => (
                <GoalCard key={goal.id} goal={goal} onPress={() => openGoal(goal.id)} />
              ))}
            </View>
          )}
        </View>

        {completed.length > 0 ? (
          <View>
            <SectionHeader title="Пройдено" />
            <View style={styles.list}>
              {completed.map((goal) => (
                <GoalCard key={goal.id} goal={goal} onPress={() => openGoal(goal.id)} />
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
  content: {
    gap: spacing.xxl,
    paddingBottom: spacing.xxxl,
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairlineStrong,
  },
  pressed: {
    opacity: 0.7,
  },
  list: {
    gap: spacing.sm,
  },
  emptyCard: {
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.xl,
    borderRadius: colors.hud ? colors.cardRadius : radius.lg,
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
    textAlign: 'center',
    maxWidth: 300,
  },
  errorText: {
    ...typography.caption,
    color: colors.danger,
  },
});
