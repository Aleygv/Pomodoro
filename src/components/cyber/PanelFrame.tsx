import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';

import { HoloSweep } from '@/components/cyber/HoloSweep';
import { EldenFrame } from '@/components/elden/EldenFrame';

import { useTheme } from '@/theme/ThemeProvider';

type PanelFrameProps = {
  color?: string;
  /** Corner bracket arm length. */
  size?: number;
  /** Also draw the chamfered corner cuts. */
  chamfer?: boolean;
  /**
   * Draw small "+" marks at the corners instead of brackets. Used by the
   * calendar, where the reference art marks the plot corners rather than
   * framing them.
   */
  plus?: boolean;
};

/**
 * Decorative HUD frame drawn as absolutely positioned siblings inside a panel.
 *
 * Absolute children are positioned against the border box, so the brackets sit
 * exactly on the panel edges regardless of its padding. Inserting this as the
 * first child of any container is enough to skin it — no wrapper component and
 * no closing-tag changes.
 */
export function PanelFrame({
  color,
  size = 13,
  chamfer = true,
  plus = false,
}: PanelFrameProps) {
  const theme = useTheme();
  const [blink] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!theme.hud) {
      return;
    }
    // Slow breathing of the frame corners, as if the panel were projected.
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(blink, {
          toValue: 0.45,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(blink, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.delay(2600),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [blink, theme.hud]);

  // Ornate themes use carved filigree instead of HUD brackets.
  if (theme.ornate) {
    return <EldenFrame color={color} rails />;
  }

  if (!theme.hud) {
    return null;
  }

  const accent = color ?? theme.accentSecondary;
  const stroke = 1.5;
  const cut = chamfer ? theme.chamfer : 0;

  if (plus) {
    const marks = [
      { top: 6, left: 6 },
      { top: 6, right: 6 },
      { bottom: 6, left: 6 },
      { bottom: 6, right: 6 },
    ];
    return (
      <>
        {marks.map((position, index) => (
          <Text
            key={index}
            pointerEvents="none"
            style={[styles.plus, position, { color: accent }]}>
            +
          </Text>
        ))}
      </>
    );
  }

  return (
    <>
      <HoloSweep color={accent} duration={3600} gap={2600} thickness={18} />
      <Animated.View
        pointerEvents="none"
        style={[styles.corner, styles.cornerGroup, { top: 3, left: 3, opacity: blink }]}>
        <Svg width={size} height={size}>
          <Line x1={0} y1={size} x2={0} y2={0} stroke={accent} strokeWidth={stroke} />
          <Line x1={0} y1={0} x2={size} y2={0} stroke={accent} strokeWidth={stroke} />
        </Svg>
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[styles.corner, styles.cornerGroup, { top: 3, right: 3, opacity: blink }]}>
        <Svg width={size} height={size}>
          <Line x1={size} y1={0} x2={size} y2={size} stroke={accent} strokeWidth={stroke} />
          <Line x1={size} y1={0} x2={0} y2={0} stroke={accent} strokeWidth={stroke} />
        </Svg>
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[styles.corner, styles.cornerGroup, { bottom: 3, left: 3, opacity: blink }]}>
        <Svg width={size} height={size}>
          <Line x1={0} y1={0} x2={0} y2={size} stroke={accent} strokeWidth={stroke} />
          <Line x1={0} y1={size} x2={size} y2={size} stroke={accent} strokeWidth={stroke} />
        </Svg>
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[styles.corner, styles.cornerGroup, { bottom: 3, right: 3, opacity: blink }]}>
        <Svg width={size} height={size}>
          <Line x1={size} y1={size} x2={size} y2={0} stroke={accent} strokeWidth={stroke} />
          <Line x1={size} y1={size} x2={0} y2={size} stroke={accent} strokeWidth={stroke} />
        </Svg>
      </Animated.View>

      {cut > 0 ? (
        <>
          {[
            { top: 0, left: 0 },
            { top: 0, right: 0 },
            { bottom: 0, left: 0 },
            { bottom: 0, right: 0 },
          ].map((position, index) => (
            <View
              key={index}
              pointerEvents="none"
              style={[
                styles.notch,
                position,
                {
                  width: cut,
                  height: cut,
                  backgroundColor: theme.background,
                  transform: [{ rotate: '45deg' }],
                  margin: -cut / 2,
                },
              ]}
            />
          ))}
        </>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  corner: {
    position: 'absolute',
    zIndex: 3,
  },
  cornerGroup: {
    opacity: 0.75,
  },
  notch: {
    position: 'absolute',
    zIndex: 2,
  },
  plus: {
    position: 'absolute',
    fontSize: 13,
    lineHeight: 15,
    fontWeight: '300',
    zIndex: 3,
    opacity: 0.6,
  },
});
