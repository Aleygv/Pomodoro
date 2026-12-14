import { useState, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';

type ChamferShapeProps = {
  children?: ReactNode;
  /** Fill colour; omit for an outline-only shape. */
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  /** Corner cut size in px. */
  cut?: number;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
};

/**
 * Rectangle with cut corners, drawn as an SVG polygon.
 *
 * Unlike the notch trick used by `ChamferBox`, this needs no knowledge of the
 * background behind it, so it works over gradients and glows. The polygon needs
 * real pixel sizes, hence the one-off `onLayout` measurement.
 */
export function ChamferShape({
  children,
  fill,
  stroke,
  strokeWidth = 1.5,
  cut = 12,
  style,
  contentStyle,
}: ChamferShapeProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });

  const { width, height } = size;
  const c = Math.min(cut, width / 2, height / 2);
  // Polygon takes "x,y x,y ..." pairs, not SVG path commands.
  const points =
    width > 0 && height > 0
      ? [
          `${c},0`,
          `${width - c},0`,
          `${width},${c}`,
          `${width},${height - c}`,
          `${width - c},${height}`,
          `${c},${height}`,
          `0,${height - c}`,
          `0,${c}`,
        ].join(' ')
      : '';

  return (
    <View
      style={style}
      onLayout={(event) => {
        const { width: w, height: h } = event.nativeEvent.layout;
        setSize((current) =>
          current.width === w && current.height === h ? current : { width: w, height: h }
        );
      }}>
      {points ? (
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          <Polygon
            points={points}
            fill={fill ?? 'none'}
            stroke={stroke ?? 'none'}
            strokeWidth={stroke ? strokeWidth : 0}
          />
        </Svg>
      ) : null}
      <View style={contentStyle}>{children}</View>
    </View>
  );
}

/**
 * Three short diagonal slashes, the "hatched" detail from the reference art.
 * `mirror` flips them for the right-hand side of a control.
 */
export function HatchMarks({
  color,
  count = 3,
  mirror = false,
  opacity = 0.55,
}: {
  color: string;
  count?: number;
  mirror?: boolean;
  opacity?: number;
}) {
  return (
    <View style={[styles.hatch, mirror && styles.hatchMirror]} pointerEvents="none">
      {Array.from({ length: count }, (_, index) => (
        <View
          key={index}
          style={[
            styles.slash,
            {
              backgroundColor: color,
              opacity,
              transform: [{ skewX: '-28deg' }],
              marginLeft: index === 0 ? 0 : 3,
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  hatch: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  hatchMirror: {
    flexDirection: 'row-reverse',
  },
  slash: {
    width: 2,
    height: 11,
  },
});
