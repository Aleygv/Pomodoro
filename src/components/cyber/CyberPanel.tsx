import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Line } from 'react-native-svg';

import { HoloScan } from '@/components/cyber/HoloScan';
import { useTheme } from '@/theme/ThemeProvider';

type CyberPanelProps = {
  children: ReactNode;
  /** Micro label printed on the top frame, e.g. SYS.LOG. */
  label?: string;
  /** Right-aligned micro label. */
  rightLabel?: string;
  /** Accent for the frame corners; defaults to the theme's cyan. */
  frameColor?: string;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  /** Draw the corner brackets. Disable for very small panels. */
  frame?: boolean;
  /** Sweep a faint holographic scanline across the panel. */
  scanline?: boolean;
};

/**
 * Chamfered panel with a HUD frame: cut corners, corner brackets, optional micro
 * labels and a holographic scanline. Renders a plain rounded card in themes
 * without `hud`, so one component serves both skins.
 */
export function CyberPanel({
  children,
  label,
  rightLabel,
  frameColor,
  style,
  contentStyle,
  frame = true,
  scanline = true,
}: CyberPanelProps) {
  const theme = useTheme();

  if (!theme.hud) {
    return (
      <View
        style={[
          styles.plain,
          { backgroundColor: theme.surface, borderColor: theme.hairline },
          style,
        ]}>
        <View style={[styles.plainContent, contentStyle]}>{children}</View>
      </View>
    );
  }

  const accent = frameColor ?? theme.accentSecondary;
  const cut = theme.chamfer;

  return (
    <View style={style}>
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: theme.surface,
            borderColor: theme.hairlineStrong,
            borderWidth: StyleSheet.hairlineWidth,
          },
        ]}
      />

      {scanline ? <HoloScan color={accent} /> : null}

      {frame ? <FrameCorners color={accent} /> : null}

      {label || rightLabel ? (
        <View pointerEvents="none" style={styles.labelRow}>
          <Text style={[styles.label, { color: accent }]} numberOfLines={1}>
            {label ?? ''}
          </Text>
          <Text style={[styles.label, { color: theme.textTertiary }]} numberOfLines={1}>
            {rightLabel ?? ''}
          </Text>
        </View>
      ) : null}

      <View style={[styles.content, contentStyle]}>{children}</View>

      {/* Cut corners drawn over the frame so the border follows the shape. */}
      <ChamferMask cut={cut} color={theme.background} />
    </View>
  );
}

/** Four L-shaped brackets just inside the panel corners. */
export function FrameCorners({ color, size = 13 }: { color: string; size?: number }) {
  const stroke = 1.5;
  const arm = size;

  return (
    <>
      <View pointerEvents="none" style={[styles.corner, { top: 3, left: 3 }]}>
        <Svg width={arm} height={arm}>
          <Line x1={0} y1={arm} x2={0} y2={0} stroke={color} strokeWidth={stroke} />
          <Line x1={0} y1={0} x2={arm} y2={0} stroke={color} strokeWidth={stroke} />
        </Svg>
      </View>
      <View pointerEvents="none" style={[styles.corner, { top: 3, right: 3 }]}>
        <Svg width={arm} height={arm}>
          <Line x1={arm} y1={0} x2={arm} y2={arm} stroke={color} strokeWidth={stroke} />
          <Line x1={arm} y1={0} x2={0} y2={0} stroke={color} strokeWidth={stroke} />
        </Svg>
      </View>
      <View pointerEvents="none" style={[styles.corner, { bottom: 3, left: 3 }]}>
        <Svg width={arm} height={arm}>
          <Line x1={0} y1={0} x2={0} y2={arm} stroke={color} strokeWidth={stroke} />
          <Line x1={0} y1={arm} x2={arm} y2={arm} stroke={color} strokeWidth={stroke} />
        </Svg>
      </View>
      <View pointerEvents="none" style={[styles.corner, { bottom: 3, right: 3 }]}>
        <Svg width={arm} height={arm}>
          <Line x1={arm} y1={arm} x2={arm} y2={0} stroke={color} strokeWidth={stroke} />
          <Line x1={arm} y1={arm} x2={0} y2={arm} stroke={color} strokeWidth={stroke} />
        </Svg>
      </View>
    </>
  );
}

/** Rotated squares that punch the corners out of the panel rectangle. */
function ChamferMask({ cut, color }: { cut: number; color: string }) {
  if (cut <= 0) {
    return null;
  }
  const half = cut / 2;
  const positions: ViewStyle[] = [
    { top: 0, left: 0 },
    { top: 0, right: 0 },
    { bottom: 0, left: 0 },
    { bottom: 0, right: 0 },
  ];

  return (
    <>
      {positions.map((position, index) => (
        <View
          key={index}
          pointerEvents="none"
          style={[
            styles.notch,
            position,
            {
              width: cut,
              height: cut,
              backgroundColor: color,
              transform: [{ rotate: '45deg' }],
              margin: -half,
            },
          ]}
        />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  plain: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  plainContent: {
    padding: 16,
  },
  content: {
    padding: 16,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingTop: 6,
    gap: 8,
  },
  label: {
    fontSize: 8,
    letterSpacing: 1.1,
    fontWeight: '600',
  },
  corner: {
    position: 'absolute',
    zIndex: 2,
  },
  notch: {
    position: 'absolute',
    zIndex: 1,
  },
});
