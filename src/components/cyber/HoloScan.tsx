import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

type HoloScanProps = {
  color: string;
  /** Full sweep duration in ms. */
  duration?: number;
};

/**
 * Holographic scanline: a faint band travelling down the panel, like a CRT
 * refresh on a projected image. Native driver, so it costs no JS frames.
 */
export function HoloScan({ color, duration = 4200 }: HoloScanProps) {
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    animation.start();
    return () => animation.stop();
  }, [duration, progress]);

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    // Travels past the panel so the band enters and leaves cleanly.
    outputRange: [-40, 620],
  });

  const opacity = progress.interpolate({
    inputRange: [0, 0.15, 0.85, 1],
    outputRange: [0, 0.5, 0.5, 0],
  });

  return (
    <View pointerEvents="none" style={styles.clip}>
      <Animated.View
        style={[styles.band, { backgroundColor: color, opacity, transform: [{ translateY }] }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  clip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  band: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 26,
    opacity: 0.14,
  },
});
