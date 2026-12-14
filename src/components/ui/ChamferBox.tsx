import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

type ChamferBoxProps = {
  children: React.ReactNode;
  /** Background colour of the shape. */
  fill: string;
  /** Border colour; omit for no border. */
  stroke?: string;
  /** Corner cut size in px. */
  chamfer: number;
  borderWidth?: number;
  style?: React.ComponentProps<typeof View>['style'];
};

/**
 * Rectangle with cut corners, the signature Cyberpunk 2077 UI shape.
 *
 * Built from four rotated square "notches" placed over the corners plus a
 * clipped core. Pure Views keep it dependency-free and crisp on every density;
 * an SVG mask would need a fixed size, which buttons do not have.
 */
export function ChamferBox({
  children,
  fill,
  stroke,
  chamfer,
  borderWidth = StyleSheet.hairlineWidth,
  style,
}: ChamferBoxProps) {
  const theme = useTheme();

  if (theme.chamfer === 0) {
    return <View style={style}>{children}</View>;
  }

  const cut = chamfer;
  const half = cut / 2;

  return (
    <View style={style}>
      {/* Core body, inset so the cut corners are not covered. */}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: fill,
            top: cut,
            bottom: cut,
            left: 0,
            right: 0,
          },
        ]}
      />
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: fill,
            left: cut,
            right: cut,
            top: 0,
            bottom: 0,
          },
        ]}
      />

      {/* Corner cuts: small squares of the background colour rotated 45°. */}
      {[
        { top: 0, left: 0 },
        { top: 0, right: 0 },
        { bottom: 0, left: 0 },
        { bottom: 0, right: 0 },
      ].map((position, index) => (
        <View
          key={index}
          pointerEvents="none"
          style={[
            styles.notch,
            position,
            {
              width: cut,
              height: cut,
              backgroundColor: theme.background,
              transform: [{ rotate: '45deg' }],
              margin: -half,
            },
          ]}
        />
      ))}

      {stroke ? (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              borderColor: stroke,
              borderWidth,
              borderTopWidth: 0,
              borderBottomWidth: 0,
              top: cut,
              bottom: cut,
            },
          ]}
        />
      ) : null}

      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  notch: {
    position: 'absolute',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
});
