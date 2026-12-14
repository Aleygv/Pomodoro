import { StyleSheet, Text, View } from 'react-native';

import { spacing, typography } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useThemedStyles } from '@/theme/ThemeProvider';

export function SectionHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      {action}
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.md,
      marginBottom: spacing.sm,
    },
    title: {
      ...typography.label,
      color: colors.textTertiary,
    },
  });
