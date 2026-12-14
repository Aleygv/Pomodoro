import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';

type HoloFlickerProps = {
  children: ReactNode;
  /** Skip the animation entirely (used for non-HUD themes). */
  disabled?: boolean;
};

/**
 * Subtle hologram instability: a slow brightness drift plus rare quick dips,
 * the way a projected image stutters. Deliberately gentle — anything stronger
 * becomes distracting on a screen you stare at for 25 minutes.
 */
export function HoloFlicker({ children, disabled = false }: HoloFlickerProps) {
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (disabled) {
      opacity.setValue(1);
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    // Long calm hold, then a short burst of two dips.
    const cycle = () => {
      if (cancelled) return;
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.82,
          duration: 90,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 130,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.delay(70),
        Animated.timing(opacity, {
          toValue: 0.88,
          duration: 60,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 160,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ]).start(() => {
        if (cancelled) return;
        timer = setTimeout(cycle, 5200 + Math.random() * 2600);
      });
    };

    timer = setTimeout(cycle, 2600 + Math.random() * 2000);

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      opacity.stopAnimation();
    };
  }, [disabled, opacity]);

  return <Animated.View style={[styles.root, { opacity }]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  root: {
    alignSelf: 'stretch',
  },
});
