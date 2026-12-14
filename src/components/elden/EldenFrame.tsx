import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Polygon } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';

type EldenFrameProps = {
  color?: string;
  /** Corner ornament size in px. */
  size?: number;
  /** Also draw thin rules along the panel edges between the corners. */
  rails?: boolean;
};

/**
 * Carved gold filigree for panel corners, standing in for the Cyberpunk HUD
 * brackets. Each corner is an L-rail with a diamond and a small curl, which is
 * enough to read as "engraved metal" at phone size without shipping bitmaps.
 *
 * Renders as absolutely positioned siblings, so it drops into any container as
 * its first child — same contract as `PanelFrame`.
 */
export function EldenFrame({ color, size = 20, rails = false }: EldenFrameProps) {
  const theme = useTheme();
  const [ember] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!theme.ornate) {
      return;
    }
    // Same rhythm as the ring, so the whole theme breathes together.
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(ember, {
          toValue: 0.6,
          duration: 3800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(ember, {
          toValue: 1,
          duration: 4200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [ember, theme.ornate]);

  if (!theme.ornate) {
    return null;
  }

  const gold = color ?? theme.accent;
  const corners = [
    { key: 'tl', style: { top: 2, left: 2 }, rotate: 0 },
    { key: 'tr', style: { top: 2, right: 2 }, rotate: 90 },
    { key: 'br', style: { bottom: 2, right: 2 }, rotate: 180 },
    { key: 'bl', style: { bottom: 2, left: 2 }, rotate: 270 },
  ] as const;

  return (
    <>
      {corners.map((corner) => (
        <Animated.View
          key={corner.key}
          pointerEvents="none"
          style={[
            styles.corner,
            corner.style,
            { opacity: ember, transform: [{ rotate: `${corner.rotate}deg` }] },
          ]}>
          <CornerGlyph size={size} color={gold} faint={theme.hairlineStrong} />
        </Animated.View>
      ))}

      {rails ? (
        <>
          <View pointerEvents="none" style={[styles.railH, styles.railTop, { backgroundColor: theme.hairline }]} />
          <View
            pointerEvents="none"
            style={[styles.railH, styles.railBottom, { backgroundColor: theme.hairline }]}
          />
          <View pointerEvents="none" style={[styles.railV, styles.railLeft, { backgroundColor: theme.hairline }]} />
          <View
            pointerEvents="none"
            style={[styles.railV, styles.railRight, { backgroundColor: theme.hairline }]}
          />
        </>
      ) : null}
    </>
  );
}

/** One corner: outer L, inner L, diamond at the elbow and a curl on the arm. */
function CornerGlyph({ size, color, faint }: { size: number; color: string; faint: string }) {
  const s = size;
  const diamond = s * 0.22;
  const cx = s * 0.3;

  return (
    <Svg width={s} height={s}>
      {/* Outer rail */}
      <Path
        d={`M0,${s} L0,0 L${s},0`}
        stroke={color}
        strokeWidth={1.2}
        fill="none"
        strokeLinecap="square"
      />
      {/* Inner parallel rail */}
      <Path
        d={`M${s * 0.18},${s * 0.82} L${s * 0.18},${s * 0.18} L${s * 0.82},${s * 0.18}`}
        stroke={faint}
        strokeWidth={0.8}
        fill="none"
      />
      {/* Diamond at the elbow */}
      <Polygon
        points={`${cx},${cx - diamond} ${cx + diamond},${cx} ${cx},${cx + diamond} ${cx - diamond},${cx}`}
        fill={color}
      />
      {/* Curl on the horizontal arm */}
      <Circle cx={s * 0.72} cy={1.4} r={1.6} fill={color} opacity={0.9} />
      {/* Curl on the vertical arm */}
      <Circle cx={1.4} cy={s * 0.72} r={1.6} fill={color} opacity={0.9} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  corner: {
    position: 'absolute',
    zIndex: 4,
  },
  railH: {
    position: 'absolute',
    left: 22,
    right: 22,
    height: StyleSheet.hairlineWidth,
  },
  railTop: {
    top: 2,
  },
  railBottom: {
    bottom: 2,
  },
  railV: {
    position: 'absolute',
    top: 22,
    bottom: 22,
    width: StyleSheet.hairlineWidth,
  },
  railLeft: {
    left: 2,
  },
  railRight: {
    right: 2,
  },
});
