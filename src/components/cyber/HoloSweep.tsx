import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

type HoloSweepProps = {
  /** Colour of the sweeping band. */
  color: string;
  /** Full sweep duration in ms. */
  duration?: number;
  /** Restart delay after one sweep finishes. */
  gap?: number;
  style?: StyleProp<ViewStyle>;
  /** Band thickness in px. */
  thickness?: number;
};

/**
 * Horizontal scanning band that travels down a container, the way a CRT or a
 * hologram refreshes. Runs on the native driver so it costs no JS frames.
 *
 * The wrapper fills the parent and measures itself, so the band always travels
 * the real height of the panel instead of a guessed constant.
 */
export function HoloSweep({
  color,
  duration = 3400,
  gap = 2400,
  style,
  thickness = 24,
}: HoloSweepProps) {
  const [progress] = useState(() => new Animated.Value(0));
  const [height, setHeight] = useState(0);

  useEffect(() => {
    if (height <= 0) {
      return;
    }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const run = () => {
      if (cancelled) return;
      progress.setValue(0);
      Animated.timing(progress, {
        toValue: 1,
        duration,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }).start(() => {
        if (cancelled) return;
        timer = setTimeout(run, gap);
      });
    };

    timer = setTimeout(run, 700);

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      progress.stopAnimation();
    };
  }, [duration, gap, height, progress]);

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    // Enter from above the top edge, leave below the bottom edge.
    outputRange: [-thickness * 2, height],
  });

  const opacity = progress.interpolate({
    inputRange: [0, 0.1, 0.85, 1],
    outputRange: [0, 0.42, 0.42, 0],
  });

  return (
    <View
      pointerEvents="none"
      style={[styles.clip, style]}
      onLayout={(event) => {
        const next = event.nativeEvent.layout.height;
        setHeight((current) => (Math.abs(current - next) < 1 ? current : next));
      }}>
      {height > 0 ? (
        <Animated.View
          style={[
            styles.band,
            { height: thickness, backgroundColor: color, opacity, transform: [{ translateY }] },
          ]}
        />
      ) : null}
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
    zIndex: 1,
  },
  band: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
});
