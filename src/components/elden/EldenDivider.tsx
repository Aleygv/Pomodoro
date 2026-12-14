import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Polygon } from 'react-native-svg';

import { typography } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

type EldenDividerProps = {
  /** Optional label printed in the middle of the rule. */
  label?: string;
  color?: string;
  /** Width of the flourish cluster in px. */
  ornamentSize?: number;
};

/**
 * Horizontal rule with a diamond and two curls, the recurring divider in the
 * Elden Ring UI. Used around the phase label and section headings.
 */
export function EldenDivider({ label, color, ornamentSize = 26 }: EldenDividerProps) {
  const theme = useTheme();

  if (!theme.ornate) {
    return null;
  }

  const gold = color ?? theme.accent;

  return (
    <View style={styles.row} pointerEvents="none">
      <View style={[styles.line, { backgroundColor: theme.hairlineStrong }]} />
      <Ornament size={ornamentSize} color={gold} />

      {label ? <Text style={[styles.label, { color: gold }]}>{label}</Text> : null}

      {label ? <Ornament size={ornamentSize} color={gold} mirrored /> : null}
      <View style={[styles.line, { backgroundColor: theme.hairlineStrong }]} />
    </View>
  );
}

/** Diamond flanked by two curls, drawn to mirror the reference flourishes. */
function Ornament({
  size,
  color,
  mirrored = false,
}: {
  size: number;
  color: string;
  mirrored?: boolean;
}) {
  const s = size;
  const mid = s / 2;
  const d = s * 0.16;

  return (
    <Svg
      width={s}
      height={s}
      style={mirrored ? { transform: [{ scaleX: -1 }] } : undefined}>
      {/* Diamond */}
      <Polygon
        points={`${mid},${mid - d} ${mid + d},${mid} ${mid},${mid + d} ${mid - d},${mid}`}
        fill="none"
        stroke={color}
        strokeWidth={1.1}
      />
      <Circle cx={mid} cy={mid} r={d * 0.34} fill={color} />
      {/* Curl to the left */}
      <Path
        d={`M${mid - d - 1},${mid} C${mid - d - 5},${mid - 3} ${mid - d - 7},${mid + 3} ${mid - d - 9},${mid}`}
        stroke={color}
        strokeWidth={0.9}
        fill="none"
        strokeLinecap="round"
        opacity={0.85}
      />
      <Circle cx={mid - d - 10} cy={mid} r={0.9} fill={color} opacity={0.9} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  label: {
    ...typography.label,
    letterSpacing: 4,
    fontSize: 13,
  },
});
