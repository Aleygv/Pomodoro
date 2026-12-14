import { StyleSheet, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';

type PanelFrameProps = {
  color?: string;
  /** Corner bracket arm length. */
  size?: number;
  /** Also draw the chamfered corner cuts. */
  chamfer?: boolean;
};

/**
 * Decorative HUD frame drawn as absolutely positioned siblings inside a panel.
 *
 * Absolute children are positioned against the border box, so the brackets sit
 * exactly on the panel edges regardless of its padding. Inserting this as the
 * first child of any container is enough to skin it — no wrapper component and
 * no closing-tag changes.
 */
export function PanelFrame({ color, size = 13, chamfer = true }: PanelFrameProps) {
  const theme = useTheme();

  if (!theme.hud) {
    return null;
  }

  const accent = color ?? theme.accentSecondary;
  const stroke = 1.5;
  const cut = chamfer ? theme.chamfer : 0;

  return (
    <>
      <View pointerEvents="none" style={[styles.corner, { top: 3, left: 3 }]}>
        <Svg width={size} height={size}>
          <Line x1={0} y1={size} x2={0} y2={0} stroke={accent} strokeWidth={stroke} />
          <Line x1={0} y1={0} x2={size} y2={0} stroke={accent} strokeWidth={stroke} />
        </Svg>
      </View>
      <View pointerEvents="none" style={[styles.corner, { top: 3, right: 3 }]}>
        <Svg width={size} height={size}>
          <Line x1={size} y1={0} x2={size} y2={size} stroke={accent} strokeWidth={stroke} />
          <Line x1={size} y1={0} x2={0} y2={0} stroke={accent} strokeWidth={stroke} />
        </Svg>
      </View>
      <View pointerEvents="none" style={[styles.corner, { bottom: 3, left: 3 }]}>
        <Svg width={size} height={size}>
          <Line x1={0} y1={0} x2={0} y2={size} stroke={accent} strokeWidth={stroke} />
          <Line x1={0} y1={size} x2={size} y2={size} stroke={accent} strokeWidth={stroke} />
        </Svg>
      </View>
      <View pointerEvents="none" style={[styles.corner, { bottom: 3, right: 3 }]}>
        <Svg width={size} height={size}>
          <Line x1={size} y1={size} x2={size} y2={0} stroke={accent} strokeWidth={stroke} />
          <Line x1={size} y1={size} x2={0} y2={size} stroke={accent} strokeWidth={stroke} />
        </Svg>
      </View>

      {cut > 0 ? (
        <>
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
                  margin: -cut / 2,
                },
              ]}
            />
          ))}
        </>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  corner: {
    position: 'absolute',
    zIndex: 3,
  },
  notch: {
    position: 'absolute',
    zIndex: 2,
  },
});
