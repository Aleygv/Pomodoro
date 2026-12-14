import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

type CyberGlowProps = {
  color: string;
  /** Diameter of the halo in px. */
  size: number;
  /** Peak opacity at the centre of the halo. */
  intensity?: number;
  /** Breathe the halo in and out, like the game's UI. */
  pulse?: boolean;
  /** Pulse cycle length in ms (one direction). */
  duration?: number;
};

/**
 * Soft radial halo behind the ring.
 *
 * This replaces the old two-rectangle gradient stand-in, whose straight edge at
 * 45 % of the screen height was clearly visible on a phone. An SVG radial
 * gradient fades to fully transparent with no boundary at all, so the colour
 * blend is smooth at any size.
 */
export function CyberGlow({
  color,
  size,
  intensity = 0.5,
  pulse = true,
  duration = 4200,
}: CyberGlowProps) {
  const [breath] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!pulse) {
      return;
    }
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, {
          toValue: 1,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(breath, {
          toValue: 0,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [breath, duration, pulse]);

  const opacity = pulse
    ? breath.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1] })
    : 1;

  const centre = size / 2;

  return (
    <View pointerEvents="none" style={styles.centre}>
      <Animated.View
        pointerEvents="none"
        style={[styles.root, { width: size, height: size, opacity }]}>
        <Svg width={size} height={size}>
          <Defs>
            <RadialGradient id="halo" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={color} stopOpacity={intensity} />
              <Stop offset="0.45" stopColor={color} stopOpacity={intensity * 0.55} />
              <Stop offset="0.72" stopColor={color} stopOpacity={intensity * 0.2} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={centre} cy={centre} r={centre} fill="url(#halo)" />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  centre: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  root: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
