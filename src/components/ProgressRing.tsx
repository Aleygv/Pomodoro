import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';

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
  /**
   * Short accent arc drawn at the head of the progress, e.g. the cyan tip in
   * the Cyberpunk reference art. Ignored when the ring is empty.
   */
  tipColor?: string;
  /** Length of the tip arc as a fraction of the full circle. */
  tipLength?: number;
  /** Count of small ticks drawn just inside the track. 0 disables them. */
  tickCount?: number;
  tickColor?: string;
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
  tipColor,
  tipLength = 0.055,
  tickCount = 0,
  tickColor,
  children,
}: ProgressRingProps) {
  const theme = useTheme();
  const track = trackColor ?? theme.hairline;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(1, Math.max(0, progress));
  const dashOffset = circumference * (1 - clamped);
  const glowColorValue = glowColor ?? color;
  const centre = size / 2;
  const rotate = `rotate(-90 ${centre} ${centre})`;

  // The tip sits at the head of the filled arc and sweeps backwards, so it reads
  // as the leading edge of the progress rather than a separate decoration.
  const tipFraction = Math.min(tipLength, clamped);
  const tipArc = circumference * tipFraction;
  const tipOffset = circumference * (1 - tipFraction) + dashOffset;

  // Ticks sit just inside the track: drawing them outside would need a larger
  // SVG box than the ring itself and they would be clipped.
  const tickRadius = radius - strokeWidth * 2.6;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        {tickCount > 0 ? (
          <>
            {Array.from({ length: tickCount }, (_, index) => {
              const angle = (index / tickCount) * Math.PI * 2 - Math.PI / 2;
              const isMajor = index % 5 === 0;
              const outer = tickRadius;
              const inner = tickRadius - (isMajor ? 7 : 3.5);
              return (
                <Line
                  key={index}
                  x1={centre + Math.cos(angle) * inner}
                  y1={centre + Math.sin(angle) * inner}
                  x2={centre + Math.cos(angle) * outer}
                  y2={centre + Math.sin(angle) * outer}
                  stroke={isMajor ? (tickColor ?? color) : track}
                  strokeOpacity={isMajor ? 0.85 : 0.5}
                  strokeWidth={isMajor ? 2 : 1}
                />
              );
            })}
          </>
        ) : null}

        <Circle
          cx={centre}
          cy={centre}
          r={radius}
          stroke={track}
          strokeWidth={strokeWidth}
          fill="transparent"
        />

        {glow ? (
          <>
            <Circle
              cx={centre}
              cy={centre}
              r={radius}
              stroke={glowColorValue}
              strokeOpacity={0.14}
              strokeWidth={strokeWidth * 8}
              fill="transparent"
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              transform={rotate}
            />
            <Circle
              cx={centre}
              cy={centre}
              r={radius}
              stroke={glowColorValue}
              strokeOpacity={0.34}
              strokeWidth={strokeWidth * 3.2}
              fill="transparent"
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              transform={rotate}
            />
          </>
        ) : null}

        <Circle
          cx={centre}
          cy={centre}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="transparent"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={dashOffset}
          transform={rotate}
        />

        {tipColor && clamped > 0 ? (
          <>
            <Circle
              cx={centre}
              cy={centre}
              r={radius}
              stroke={tipColor}
              strokeOpacity={0.3}
              strokeWidth={strokeWidth * 4}
              fill="transparent"
              strokeDasharray={`${tipArc} ${circumference}`}
              strokeDashoffset={tipOffset}
              strokeLinecap="round"
              transform={rotate}
            />
            <Circle
              cx={centre}
              cy={centre}
              r={radius}
              stroke={tipColor}
              strokeWidth={strokeWidth}
              fill="transparent"
              strokeDasharray={`${tipArc} ${circumference}`}
              strokeDashoffset={tipOffset}
              strokeLinecap="round"
              transform={rotate}
            />
          </>
        ) : null}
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
