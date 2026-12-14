import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useTheme, useThemedStyles } from '@/theme/ThemeProvider';

type SeriesDotsProps = {
  total: number;
  /** Number of finished pomodoros in the series. */
  completed: number;
  color: string;
  /** Highlights the pomodoro that is being worked on right now. */
  activeIndex: number | null;
  /** Border colour of the pending dots; adapts to photo backgrounds. */
  emptyColor?: string;
};

export function SeriesDots({
  total,
  completed,
  color,
  activeIndex,
  emptyColor,
}: SeriesDotsProps) {
  const colors = useTheme();
  const styles = useThemedStyles(createStyles);
  const pendingColor = emptyColor ?? colors.hairlineStrong;

  const count = Math.max(1, Math.min(total, 10));
  return (
    <View style={styles.row}>
      {Array.from({ length: count }, (_, index) => {
        const isDone = index < completed;
        const isActive = activeIndex !== null && index === activeIndex;
        return (
          <View
            key={index}
            style={[
              styles.dot,
              isDone && { backgroundColor: color, borderColor: color },
              isActive && { borderColor: color, backgroundColor: 'transparent' },
              !isDone && !isActive && { borderColor: pendingColor },
            ]}
          />
        );
      })}
    </View>
  );
}

const createStyles = (_colors: Palette) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      borderWidth: 1.5,
      backgroundColor: 'transparent',
    },
  });
