import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import Svg, { Circle, Defs, Line, Polygon, Stop, LinearGradient } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';

type EldenRingDecorProps = {
  /** Diameter of the ring in px, matching ProgressRing's size. */
  ringSize: number;
  color?: string;
};

/**
 * Engraved frame around the countdown: two concentric gold rings with rune
 * marks between them and a diamond at each cardinal point.
 *
 * Sits behind `ProgressRing`, which draws the actual progress arc, so the
 * ornament never has to know about progress.
 *
 * The whole ornament breathes: a slow golden shimmer travels over it and the
 * cardinal diamonds flare a little brighter on the same cycle, the way
 * engraved gold catches firelight in the game.
 */
export function EldenRingDecor({ ringSize, color }: EldenRingDecorProps) {
  const theme = useTheme();
  const [shimmer] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!theme.ornate) {
      return;
    }
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, {
          toValue: 1,
          duration: 3800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(shimmer, {
          toValue: 0,
          duration: 4200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [shimmer, theme.ornate]);

  if (!theme.ornate) {
    return null;
  }

  const gold = color ?? theme.accent;
  const outer = ringSize;
  const centre = outer / 2;
  // Radii, from the outside in.
  const rOuter = centre - 1;
  const rInner = centre - 13;
  const rRun = centre - 20;

  const runeCount = 32;
  const cardinals = [0, 90, 180, 270];

  // Ring brightness breathes between a dull ember and a lit edge, the way
  // engraved gold catches torchlight in the game.
  const ringOpacity = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [0.82, 1],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.centre,
        {
          width: outer,
          height: outer,
          marginLeft: -outer / 2,
          marginTop: -outer / 2,
          opacity: ringOpacity,
        },
      ]}>
      <Svg width={outer} height={outer}>
        <Defs>
          <LinearGradient id="eldenRingGold" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={theme.accentTertiary} stopOpacity={0.95} />
            <Stop offset="0.45" stopColor={gold} stopOpacity={0.8} />
            <Stop offset="1" stopColor={gold} stopOpacity={0.45} />
          </LinearGradient>
          <LinearGradient id="eldenRingEmber" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={theme.accentTertiary} stopOpacity={0.5} />
            <Stop offset="1" stopColor={gold} stopOpacity={0} />
          </LinearGradient>
        </Defs>

        {/* Soft inner glow: the "smoulder" that keeps the gold alive. */}
        <Circle
          cx={centre}
          cy={centre}
          r={rRun - 6}
          stroke="url(#eldenRingEmber)"
          strokeWidth={12}
          strokeOpacity={0.1}
          fill="none"
        />

        {/* Outer and inner rings */}
        <Circle cx={centre} cy={centre} r={rOuter} stroke="url(#eldenRingGold)" strokeWidth={1.6} fill="none" />
        <Circle cx={centre} cy={centre} r={rInner} stroke="url(#eldenRingGold)" strokeWidth={1.2} fill="none" />
        <Circle cx={centre} cy={centre} r={rRun} stroke={gold} strokeOpacity={0.22} strokeWidth={0.8} fill="none" />

        {/* Rune ticks between the two rings */}
        {Array.from({ length: runeCount }, (_, index) => {
          const angle = (index / runeCount) * Math.PI * 2 - Math.PI / 2;
          const isCardinal = index % (runeCount / 4) === 0;
          if (isCardinal) {
            return null;
          }
          const len = index % 2 === 0 ? 7 : 4;
          const start = rInner + 1;
          return (
            <Line
              key={index}
              x1={centre + Math.cos(angle) * start}
              y1={centre + Math.sin(angle) * start}
              x2={centre + Math.cos(angle) * (start + len)}
              y2={centre + Math.sin(angle) * (start + len)}
              stroke={gold}
              strokeOpacity={0.55}
              strokeWidth={1.2}
            />
          );
        })}

        {/* Cardinal diamonds, straddling both rings */}
        {cardinals.map((degrees) => {
          const angle = (degrees / 180) * Math.PI - Math.PI / 2;
          const cx = centre + Math.cos(angle) * (rInner + 6);
          const cy = centre + Math.sin(angle) * (rInner + 6);
          const d = 7;
          return (
            <Polygon
              key={degrees}
              points={`${cx},${cy - d} ${cx + d * 0.62},${cy} ${cx},${cy + d} ${cx - d * 0.62},${cy}`}
              fill={theme.surfaceSunken}
              stroke="url(#eldenRingGold)"
              strokeWidth={1.4}
            />
          );
        })}

        {/* Smaller diamonds on the diagonals */}
        {[45, 135, 225, 315].map((degrees) => {
          const angle = (degrees / 180) * Math.PI - Math.PI / 2;
          const cx = centre + Math.cos(angle) * (rInner + 6);
          const cy = centre + Math.sin(angle) * (rInner + 6);
          const d = 3.4;
          return (
            <Polygon
              key={degrees}
              points={`${cx},${cy - d} ${cx + d * 0.62},${cy} ${cx},${cy + d} ${cx - d * 0.62},${cy}`}
              fill={gold}
              opacity={0.8}
            />
          );
        })}
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  centre: {
    position: 'absolute',
    left: '50%',
    top: '50%',
  },
});
