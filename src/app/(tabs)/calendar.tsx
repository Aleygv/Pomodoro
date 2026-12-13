import { StyleSheet, Text } from 'react-native';

import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Surface } from '@/components/Surface';
import { formatMonthTitle } from '@/lib/date';
import { colors, spacing, typography } from '@/theme';

export default function CalendarScreen() {
  return (
    <Screen>
      <ScreenHeader
        title="Календарь"
        subtitle="История фокуса по дням и категориям."
      />

      <Surface style={styles.card}>
        <Text style={styles.month}>{formatMonthTitle(new Date())}</Text>
        <Text style={styles.text}>
          Здесь появится сетка месяца с цветовой индикацией категорий, а по тапу на день — шторка
          с хронологией сессий.
        </Text>
      </Surface>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    paddingVertical: spacing.xxl,
    alignItems: 'center',
  },
  month: {
    ...typography.sectionTitle,
    color: colors.textPrimary,
  },
  text: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 320,
  },
});
