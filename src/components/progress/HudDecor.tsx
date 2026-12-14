import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { typography } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

type HudDecorProps = {
  /** Left micro label, e.g. SYS.POMODORO. */
  leftLabel: string;
  /** Right micro label, e.g. TIMER_01. */
  rightLabel: string;
  /** Ring diameter, so the labels hug the ring instead of the screen edge. */
  ringSize: number;
  accent: string;
};

const CORNER = 26;
const CORNER_WIDTH = 2;

/**
 * Cyberpunk HUD chrome around the timer: corner brackets, side labels with
 * telemetry dashes and a blinking accent. Rendered only for themes with
 * `hud: true`.
 *
 * Corner brackets are plain Views with borders rather than SVG paths, because
 * SVG path data cannot reference percentage sizes.
 */
export function HudDecor({ leftLabel, rightLabel, ringSize, accent }: HudDecorProps) {
  const theme = useTheme();
  const [blink] = useState(() => new Animated.Value(1));

  // Labels sit immediately outside the ring: their inner edge is pinned to the
  // ring's outer edge, so they never overlap the clock regardless of width.
  const labelOffset = ringSize / 2 + 7;

  useEffect(() => {
    if (!theme.hud) {
      return;
    }
    // Irregular blink, the way a projected HUD stutters: long hold, short dip.
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const cycle = () => {
      if (cancelled) return;
      Animated.sequence([
        Animated.timing(blink, {
          toValue: 0.35,
          duration: 110,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(blink, {
          toValue: 1,
          duration: 180,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ]).start(() => {
        if (cancelled) return;
        timer = setTimeout(cycle, 3400 + Math.random() * 2600);
      });
    };

    timer = setTimeout(cycle, 1800 + Math.random() * 1400);

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      blink.stopAnimation();
    };
  }, [blink, theme.hud]);

  if (!theme.hud) {
    return null;
  }

  const cyan = theme.accentSecondary;
  const red = theme.accent;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {/* Cyan outer brackets with a short red accent stroke beside each one. */}
      <View style={[styles.corner, styles.topLeft, { borderColor: cyan }]} />
      <View style={[styles.corner, styles.topRight, { borderColor: cyan }]} />
      <View style={[styles.corner, styles.bottomLeft, { borderColor: cyan }]} />
      <View style={[styles.corner, styles.bottomRight, { borderColor: cyan }]} />

      <View style={[styles.accent, styles.accentTopLeft, { backgroundColor: red }]} />
      <View style={[styles.accent, styles.accentTopRight, { backgroundColor: red }]} />
      <View style={[styles.accent, styles.accentBottomLeft, { backgroundColor: red }]} />
      <View style={[styles.accent, styles.accentBottomRight, { backgroundColor: red }]} />

      <View style={[styles.sideLabel, styles.sideLabelLeft, { marginRight: labelOffset }]}>
        <Text style={[styles.labelText, { color: cyan }]}>{leftLabel}</Text>
        <View style={styles.labelBars}>
          <View style={[styles.labelBar, { backgroundColor: cyan }]} />
          <View style={[styles.labelBar, { width: 14, backgroundColor: cyan }]} />
          <View style={[styles.labelBar, { width: 22, backgroundColor: red }]} />
        </View>
      </View>

      <Animated.View
        style={[
          styles.sideLabel,
          styles.sideLabelRight,
          { opacity: blink, marginLeft: labelOffset },
        ]}>
        <Text style={[styles.labelText, { color: cyan }]}>{rightLabel}</Text>
        <View style={[styles.labelBars, styles.labelBarsRight]}>
          <View style={[styles.labelBar, { width: 22, backgroundColor: red }]} />
          <View style={[styles.labelBar, { width: 14, backgroundColor: cyan }]} />
          <View style={[styles.labelBar, { backgroundColor: cyan }]} />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  corner: {
    position: 'absolute',
    width: CORNER,
    height: CORNER,
    opacity: 0.7,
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
  accent: {
    position: 'absolute',
    width: 18,
    height: 2,
    opacity: 0.9,
  },
  accentTopLeft: {
    top: CORNER + 5,
    left: 0,
  },
  accentTopRight: {
    top: CORNER + 5,
    right: 0,
  },
  accentBottomLeft: {
    bottom: CORNER + 5,
    left: 0,
  },
  accentBottomRight: {
    bottom: CORNER + 5,
    right: 0,
  },
  sideLabel: {
    position: 'absolute',
    top: '34%',
    gap: 4,
  },
  sideLabelLeft: {
    right: '50%',
    alignItems: 'flex-end',
  },
  sideLabelRight: {
    left: '50%',
    alignItems: 'flex-start',
  },
  labelText: {
    ...typography.label,
    fontSize: 7,
    letterSpacing: 0.8,
    opacity: 0.8,
  },
  labelBars: {
    gap: 2,
    alignItems: 'flex-end',
  },
  labelBarsRight: {
    alignItems: 'flex-start',
  },
  labelBar: {
    height: 1.5,
    width: 22,
    opacity: 0.45,
  },
});
