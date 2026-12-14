import { useEffect, useRef } from 'react';
import type { ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { toDateKey, yearMonthLabels } from '@/lib/date';
import { spacing, typography, withAlpha } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useTheme, useThemedStyles } from '@/theme/ThemeProvider';

type YearHeatmapProps = {
  year: number;
  weeks: Date[][];
  totalByDate: Map<string, number>;
  colorByDate: Map<string, string>;
  maxDaySec: number;
  selectedKey: string | null;
  onSelectDay: (dateKey: string) => void;
};

const CELL = 13;
const GAP = 3;
const COLUMN_WIDTH = CELL + GAP;
const ROW_LABELS = ['Пн', 'Ср', 'Пт'];

/** Four intensity steps, relative to the busiest day of the year. */
function intensityLevel(totalSec: number, maxDaySec: number): 0 | 1 | 2 | 3 | 4 {
  if (totalSec <= 0) return 0;
  const ratio = maxDaySec > 0 ? totalSec / maxDaySec : 0;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

const LEVEL_ALPHA: Record<number, number> = {
  1: 0.22,
  2: 0.45,
  3: 0.7,
  4: 1,
};

export function YearHeatmap({
  year,
  weeks,
  totalByDate,
  colorByDate,
  maxDaySec,
  selectedKey,
  onSelectDay,
}: YearHeatmapProps) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const labels = yearMonthLabels(year);

  // Open on the most recent activity: the current week sits at the right edge.
  useEffect(() => {
    const timer = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: false });
    }, 60);
    return () => clearTimeout(timer);
  }, [year]);

  return (
    <View>
      <View style={styles.body}>
        <View style={styles.labelGutter}>
          {ROW_LABELS.map((label, index) => (
            <Text key={label} style={[styles.rowLabel, { top: 18 + index * (CELL + GAP) * 2 }]}>
              {label}
            </Text>
          ))}
        </View>
        <View style={styles.gridWrapper}>
          <View style={styles.monthRow}>
            {labels.map((item) => (
              <Text
                key={item.label}
                style={[styles.monthLabel, { left: item.weekIndex * COLUMN_WIDTH }]}
                numberOfLines={1}>
                {item.label}
              </Text>
            ))}
          </View>

          <ScrollView
            ref={scrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.grid}>
            {weeks.map((week, weekIndex) => (
              <View key={`week-${weekIndex}`} style={styles.column}>
                {week.map((day) => {
                  const dateKey = toDateKey(day);
                  const inYear = day.getFullYear() === year;
                  const total = totalByDate.get(dateKey) ?? 0;
                  const level = intensityLevel(total, maxDaySec);
                  const color = colorByDate.get(dateKey) ?? theme.textPrimary;
                  const isSelected = dateKey === selectedKey;

                  return (
                    <Pressable
                      key={dateKey}
                      accessibilityRole="button"
                      accessibilityLabel={`${day.getDate()}, ${Math.round(total / 60)} минут`}
                      onPress={() => onSelectDay(dateKey)}
                      style={[
                        styles.cell,
                        {
                          backgroundColor:
                            level === 0
                              ? theme.surfaceSunken
                              : withAlpha(color, LEVEL_ALPHA[level]),
                          borderColor: isSelected ? theme.textPrimary : 'transparent',
                          opacity: inYear ? 1 : 0.28,
                        },
                      ]}
                    />
                  );
                })}
              </View>
            ))}
          </ScrollView>
        </View>
      </View>

      <View style={styles.legend}>
        <Text style={styles.legendText}>меньше</Text>
        {[0, 1, 2, 3, 4].map((level) => (
          <View
            key={level}
            style={[
              styles.legendCell,
              {
                backgroundColor:
                  level === 0
                    ? theme.surfaceSunken
                    : withAlpha(theme.textPrimary, LEVEL_ALPHA[level]),
              },
            ]}
          />
        ))}
        <Text style={styles.legendText}>больше</Text>
      </View>
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    body: {
      flexDirection: 'row',
    },
    labelGutter: {
      width: 22,
      paddingTop: 18,
      position: 'relative',
    },
    rowLabel: {
      ...typography.label,
      fontSize: 9,
      letterSpacing: 0,
      color: colors.textTertiary,
      position: 'absolute',
      left: 0,
    },
    gridWrapper: {
      flex: 1,
      overflow: 'hidden',
    },
    monthRow: {
      height: 16,
      position: 'relative',
    },
    monthLabel: {
      ...typography.label,
      fontSize: 9,
      letterSpacing: 0,
      color: colors.textTertiary,
      position: 'absolute',
      top: 0,
      width: 34,
    },
    grid: {
      flexDirection: 'row',
    },
    column: {
      gap: GAP,
      marginRight: GAP,
    },
    cell: {
      width: CELL,
      height: CELL,
      borderRadius: 3,
      borderWidth: 1,
    },
    legend: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: spacing.xs,
      marginTop: spacing.md,
      paddingLeft: 22,
    },
    legendText: {
      ...typography.caption,
      fontSize: 11,
      color: colors.textTertiary,
    },
    legendCell: {
      width: 10,
      height: 10,
      borderRadius: 2,
    },
  });
