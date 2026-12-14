import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';

/** A single soft light blob, like an out-of-focus ember. */
type Bokeh = {
  /** 0..1 of screen width. */
  x: number;
  /** 0..1 of screen height. */
  y: number;
  /** Diameter in px. */
  size: number;
  opacity: number;
  /** Drift amplitude in px and period in ms. */
  drift: number;
  duration: number;
  color: 'gold' | 'ember';
};

const BOKEH: Bokeh[] = [
  { x: 0.12, y: 0.16, size: 190, opacity: 0.16, drift: 14, duration: 9000, color: 'gold' },
  { x: 0.78, y: 0.1, size: 130, opacity: 0.12, drift: 10, duration: 11000, color: 'gold' },
  { x: 0.88, y: 0.3, size: 220, opacity: 0.1, drift: 16, duration: 13000, color: 'ember' },
  { x: 0.06, y: 0.44, size: 150, opacity: 0.09, drift: 12, duration: 10000, color: 'ember' },
  { x: 0.42, y: 0.06, size: 90, opacity: 0.14, drift: 8, duration: 8500, color: 'gold' },
  { x: 0.62, y: 0.52, size: 170, opacity: 0.07, drift: 18, duration: 14000, color: 'gold' },
  { x: 0.3, y: 0.62, size: 120, opacity: 0.06, drift: 10, duration: 12000, color: 'ember' },
];

/**
 * Elden Ring backdrop: a warm near-black wash, a faint golden light from above
 * and slow-drifting bokeh blobs.
 *
 * Radial gradients only — no hard edges anywhere, which is what separates this
 * from the Cyberpunk backdrop's grid.
 */
export function EldenBackground() {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!theme.ornate) {
      return;
    }
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 7000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 7000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [pulse, theme.ornate]);

  if (!theme.ornate) {
    return null;
  }

  const haloSize = Math.max(width * 1.6, height);
  const haloOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0.85] });

  return (
    <View pointerEvents="none" style={styles.root}>
      {/* Warm light falling from above, like torchlight through the canopy. */}
      <Animated.View
        style={[
          styles.halo,
          { width: haloSize, height: haloSize, left: (width - haloSize) / 2, opacity: haloOpacity },
        ]}>
        <Svg width={haloSize} height={haloSize}>
          <Defs>
            <RadialGradient id="eldenHalo" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={theme.accent} stopOpacity={0.16} />
              <Stop offset="0.45" stopColor={theme.accent} stopOpacity={0.06} />
              <Stop offset="1" stopColor={theme.accent} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={haloSize / 2} cy={haloSize / 2} r={haloSize / 2} fill="url(#eldenHalo)" />
        </Svg>
      </Animated.View>

      {BOKEH.map((blob, index) => (
        <BokehLight key={index} blob={blob} width={width} height={height} index={index} />
      ))}

      {/* Vignette as gradients: hard-edged overlay Views were the exact bug
          that made the Cyberpunk backdrop show a visible seam on phones. */}
      <View style={styles.vignette}>
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id="vignetteTop" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#000000" stopOpacity={0.55} />
              <Stop offset="1" stopColor="#000000" stopOpacity={0} />
            </LinearGradient>
            <LinearGradient id="vignetteBottom" x1="0" y1="1" x2="0" y2="0">
              <Stop offset="0" stopColor="#000000" stopOpacity={0.6} />
              <Stop offset="1" stopColor="#000000" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect x={0} y={0} width={width} height={height * 0.22} fill="url(#vignetteTop)" />
          <Rect
            x={0}
            y={height * 0.72}
            width={width}
            height={height * 0.28}
            fill="url(#vignetteBottom)"
          />
        </Svg>
      </View>
    </View>
  );
}

function BokehLight({
  blob,
  width,
  height,
  index,
}: {
  blob: Bokeh;
  width: number;
  height: number;
  index: number;
}) {
  const theme = useTheme();
  const [phase] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(phase, {
          toValue: 1,
          duration: blob.duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(phase, {
          toValue: 0,
          duration: blob.duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [blob.duration, phase]);

  const translateY = phase.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -blob.drift],
  });

  const color = blob.color === 'gold' ? theme.accent : theme.danger;

  return (
    <Animated.View
      style={[
        styles.blob,
        {
          width: blob.size,
          height: blob.size,
          left: blob.x * width - blob.size / 2,
          top: blob.y * height - blob.size / 2,
          opacity: blob.opacity,
          transform: [{ translateY }],
        },
      ]}>
      <Svg width={blob.size} height={blob.size}>
        <Defs>
          <RadialGradient id={`bokeh${index}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={0.55} />
            <Stop offset="0.6" stopColor={color} stopOpacity={0.28} />
            <Stop offset="0.88" stopColor={color} stopOpacity={0.1} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={blob.size / 2} cy={blob.size / 2} r={blob.size / 2} fill={`url(#bokeh${index})`} />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  halo: {
    position: 'absolute',
    top: -260,
  },
  blob: {
    position: 'absolute',
  },
  vignette: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});
