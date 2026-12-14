import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';

/**
 * Cyberpunk backdrop.
 *
 * Two radial gradients (crimson from the top, cyan from the bottom) plus a faint
 * horizontal data grid. Radial gradients are used deliberately: the previous
 * version stacked plain Views with a fixed height, which produced a hard colour
 * edge that only became obvious on a phone screen.
 *
 * Only mounted for themes with `hud`, so the OLED skin stays pure black.
 */
export function CyberBackground() {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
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

  const topOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0.9] });
  const bottomOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.8, 0.45] });

  // Halo diameter is generous so the falloff never reaches the screen edge.
  const topSize = Math.max(width * 1.5, height * 0.9);
  const bottomSize = Math.max(width * 1.4, height * 0.8);

  return (
    <View pointerEvents="none" style={styles.root}>
      <Animated.View
        style={[
          styles.glowTop,
          { width: topSize, height: topSize, left: (width - topSize) / 2, opacity: topOpacity },
        ]}>
        <Svg width={topSize} height={topSize}>
          <Defs>
            <RadialGradient id="bgTop" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={theme.accent} stopOpacity={0.3} />
              <Stop offset="0.5" stopColor={theme.accent} stopOpacity={0.1} />
              <Stop offset="1" stopColor={theme.accent} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={topSize / 2} cy={topSize / 2} r={topSize / 2} fill="url(#bgTop)" />
        </Svg>
      </Animated.View>

      <Animated.View
        style={[
          styles.glowBottom,
          {
            width: bottomSize,
            height: bottomSize,
            left: (width - bottomSize) / 2,
            opacity: bottomOpacity,
          },
        ]}>
        <Svg width={bottomSize} height={bottomSize}>
          <Defs>
            <RadialGradient id="bgBottom" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={theme.accentSecondary} stopOpacity={0.16} />
              <Stop offset="0.55" stopColor={theme.accentSecondary} stopOpacity={0.05} />
              <Stop offset="1" stopColor={theme.accentSecondary} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={bottomSize / 2} cy={bottomSize / 2} r={bottomSize / 2} fill="url(#bgBottom)" />
        </Svg>
      </Animated.View>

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
    top: -260,
  },
  glowBottom: {
    position: 'absolute',
    bottom: -240,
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
