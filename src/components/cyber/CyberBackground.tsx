import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

/**
 * Cyberpunk backdrop: two slow-breathing glows (crimson top, cyan bottom) plus a
 * faint data grid. Only mounted for themes with `hud`, so the OLED skin keeps a
 * true-black background with nothing drawn on it.
 */
export function CyberBackground() {
  const theme = useTheme();
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!theme.hud) {
      return;
    }
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 5200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 5200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [pulse, theme.hud]);

  if (!theme.hud) {
    return null;
  }

  const topOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.05, 0.11] });
  const bottomOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.09, 0.03] });

  return (
    <View pointerEvents="none" style={styles.root}>
      <Animated.View
        style={[styles.glowTop, { backgroundColor: theme.accent, opacity: topOpacity }]}
      />
      <Animated.View
        style={[
          styles.glowBottom,
          { backgroundColor: theme.accentSecondary, opacity: bottomOpacity },
        ]}
      />
      <View style={styles.grid}>{renderGrid(theme.hairline)}</View>
    </View>
  );
}

/** Sparse horizontal rules, cheap enough to render as plain Views. */
function renderGrid(color: string) {
  return Array.from({ length: 22 }, (_, index) => (
    <View
      key={index}
      style={{
        height: StyleSheet.hairlineWidth,
        backgroundColor: color,
        opacity: index % 4 === 0 ? 0.5 : 0.18,
        marginTop: 46,
      }}
    />
  ));
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  glowTop: {
    position: 'absolute',
    top: -180,
    left: -80,
    right: -80,
    height: 460,
    borderRadius: 300,
  },
  glowBottom: {
    position: 'absolute',
    bottom: -200,
    left: -100,
    right: -100,
    height: 480,
    borderRadius: 320,
  },
  grid: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.35,
  },
});
