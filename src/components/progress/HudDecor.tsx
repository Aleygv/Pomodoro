import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';

import { typography } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

type HudDecorProps = {
  /** Left micro label, e.g. SYS.POMODORO. */
  leftLabel: string;
  /** Right micro label, e.g. TIMER_01. */
  rightLabel: string;
  /** Ring diameter, used to place the ticks and side labels. */
  ringSize: number;
  accent: string;
};

/**
 * Cyberpunk HUD chrome around the timer: corner brackets, dashed ring ticks and
 * two system-style labels. Rendered only for themes with `hud: true`.
 *
 * Corner brackets are plain Views with borders rather than SVG paths, because
 * SVG path data cannot reference percentage sizes.
 */
export function HudDecor({ leftLabel, rightLabel, ringSize, accent }: HudDecorProps) {
  const theme = useTheme();

  if (!theme.hud) {
    return null;
  }

  const cyan = theme.accentSecondary;
  const outer = ringSize + 44;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[styles.corner, styles.topLeft, { borderColor: cyan }]} />
      <View style={[styles.corner, styles.topRight, { borderColor: cyan }]} />
      <View style={[styles.corner, styles.bottomLeft, { borderColor: cyan }]} />
      <View style={[styles.corner, styles.bottomRight, { borderColor: cyan }]} />

      <View style={styles.ringWrapper}>
        <Svg width={outer} height={outer}>
          {Array.from({ length: 60 }, (_, index) => {
            const angle = (index / 60) * Math.PI * 2 - Math.PI / 2;
            const rim = outer / 2 - 2;
            const isMajor = index % 5 === 0;
            const inner = rim - (isMajor ? 9 : 4);
            const cx = outer / 2;
            const cy = outer / 2;
            return (
              <Line
                key={index}
                x1={cx + Math.cos(angle) * inner}
                y1={cy + Math.sin(angle) * inner}
                x2={cx + Math.cos(angle) * rim}
                y2={cy + Math.sin(angle) * rim}
                stroke={isMajor ? accent : cyan}
                strokeOpacity={isMajor ? 0.7 : 0.28}
                strokeWidth={isMajor ? 2 : 1}
              />
            );
          })}
          <Circle
            cx={outer / 2}
            cy={outer / 2}
            r={outer / 2 - 16}
            stroke={cyan}
            strokeOpacity={0.12}
            strokeWidth={1}
            fill="none"
          />
        </Svg>
      </View>

      <View style={[styles.sideLabel, styles.sideLabelLeft]}>
        <Text style={[styles.labelText, { color: cyan }]}>{leftLabel}</Text>
        <View style={styles.labelBars}>
          <View style={[styles.labelBar, { backgroundColor: cyan }]} />
          <View style={[styles.labelBar, { width: 14, backgroundColor: cyan }]} />
          <View style={[styles.labelBar, { width: 22, backgroundColor: cyan }]} />
        </View>
      </View>

      <View style={[styles.sideLabel, styles.sideLabelRight]}>
        <Text style={[styles.labelText, { color: cyan }]}>{rightLabel}</Text>
        <View style={[styles.labelBars, styles.labelBarsRight]}>
          <View style={[styles.labelBar, { width: 22, backgroundColor: cyan }]} />
          <View style={[styles.labelBar, { width: 14, backgroundColor: cyan }]} />
          <View style={[styles.labelBar, { backgroundColor: cyan }]} />
        </View>
      </View>
    </View>
  );
}

const CORNER = 26;
const CORNER_WIDTH = 2;

const styles = StyleSheet.create({
  corner: {
    position: 'absolute',
    width: CORNER,
    height: CORNER,
    opacity: 0.55,
  },
  topLeft: {
    top: 0,
    left: 0,
    borderTopWidth: CORNER_WIDTH,
    borderLeftWidth: CORNER_WIDTH,
  },
  topRight: {
    top: 0,
    right: 0,
    borderTopWidth: CORNER_WIDTH,
    borderRightWidth: CORNER_WIDTH,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: CORNER_WIDTH,
    borderLeftWidth: CORNER_WIDTH,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: CORNER_WIDTH,
    borderRightWidth: CORNER_WIDTH,
  },
  ringWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sideLabel: {
    position: 'absolute',
    top: '34%',
    gap: 4,
  },
  sideLabelLeft: {
    left: 4,
    alignItems: 'flex-start',
  },
  sideLabelRight: {
    right: 4,
    alignItems: 'flex-end',
  },
  labelText: {
    ...typography.label,
    fontSize: 7,
    letterSpacing: 0.8,
    opacity: 0.75,
  },
  labelBars: {
    gap: 2,
    alignItems: 'flex-start',
  },
  labelBarsRight: {
    alignItems: 'flex-end',
  },
  labelBar: {
    height: 1.5,
    width: 22,
    opacity: 0.35,
  },
});
