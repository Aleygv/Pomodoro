import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';

type ProgressRingProps = {
  /** 0..1 */
  progress: number;
  color: string;
  /** Colour of the unfilled track; adapts to photo backgrounds. */
  trackColor?: string;
  size?: number;
  strokeWidth?: number;
  /** Draws a soft halo behind the arc. Works on Android, unlike `shadow`. */
  glow?: boolean;
  glowColor?: string;
  children?: ReactNode;
};

/**
 * Thin circular progress. The track is a faint hairline so the ring stays
 * subtle on a black background.
 *
 * The glow is a second, much wider circle at low opacity underneath the arc:
 * React Native's `shadow*` props are ignored on Android for SVG children, so a
 * layered stroke is the only reliable way to fake a neon bloom.
 */
export function ProgressRing({
  progress,
  color,
  trackColor,
  size = 268,
  strokeWidth = 5,
  glow = false,
  glowColor,
  children,
}: ProgressRingProps) {
  const theme = useTheme();
  const track = trackColor ?? theme.hairline;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(1, Math.max(0, progress));
  const dashOffset = circumference * (1 - clamped);
  const glowColorValue = glowColor ?? color;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={track}
          strokeWidth={strokeWidth}
          fill="transparent"
        />
        {glow ? (
          <>
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={glowColorValue}
              strokeOpacity={0.12}
              strokeWidth={strokeWidth * 7}
              fill="transparent"
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={glowColorValue}
              strokeOpacity={0.3}
              strokeWidth={strokeWidth * 3}
              fill="transparent"
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          </>
        ) : null}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="transparent"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={dashOffset}
          // Start the arc at 12 o'clock.
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
