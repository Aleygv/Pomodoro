import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Polygon, Rect, Stop } from 'react-native-svg';

import { spacing, typography } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

type EldenButtonProps = {
  label: string;
  onPress: () => void;
  icon: keyof typeof Ionicons.glyphMap;
  accessibilityLabel?: string;
  disabled?: boolean;
  compactIcon?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * Wide gold plaque from the Elden Ring reference: a brushed-metal gradient,
 * an engraved double border, a diamond at each end and filigree notches.
 *
 * The plaque is drawn with SVG so the gradient and the notched ends scale with
 * the button instead of being baked into an image.
 */
export function EldenButton({
  label,
  onPress,
  icon,
  accessibilityLabel,
  disabled = false,
  compactIcon = false,
  style,
}: EldenButtonProps) {
  const theme = useTheme();
  const [size, setSize] = useState({ width: 0, height: 0 });

  const { width, height } = size;
  const notch = 14;
  const inset = 5;

  // Outer plaque: straight top and bottom, notched corners on the ends.
  const outline =
    width > 0
      ? [
          `${notch},0`,
          `${width - notch},0`,
          `${width},${height / 2}`,
          `${width - notch},${height}`,
          `${notch},${height}`,
          `0,${height / 2}`,
        ].join(' ')
      : '';

  // Inner engraved border, inset from the outline.
  const inner =
    width > 0
      ? [
          `${notch + inset * 0.6},${inset}`,
          `${width - notch - inset * 0.6},${inset}`,
          `${width - inset * 0.5},${height / 2}`,
          `${width - notch - inset * 0.6},${height - inset}`,
          `${notch + inset * 0.6},${height - inset}`,
          `${inset * 0.5},${height / 2}`,
        ].join(' ')
      : '';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.press,
        { shadowColor: theme.glow, shadowOpacity: pressed ? 0.2 : theme.glowOpacity },
        disabled && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
      onLayout={(event) => {
        const { width: w, height: h } = event.nativeEvent.layout;
        setSize((current) =>
          current.width === w && current.height === h ? current : { width: w, height: h }
        );
      }}>
      {outline ? (
        <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Defs>
            <LinearGradient id="eldenPlaque" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#E4C98A" />
              <Stop offset="0.28" stopColor="#C9A961" />
              <Stop offset="0.62" stopColor="#A88A45" />
              <Stop offset="1" stopColor="#D8BC7C" />
            </LinearGradient>
          </Defs>

          <Polygon points={outline} fill="url(#eldenPlaque)" />
          {/* Engraved double border */}
          <Polygon points={inner} fill="none" stroke="#3A2E17" strokeOpacity={0.5} strokeWidth={1} />
          <Polygon
            points={outline}
            fill="none"
            stroke="#F0DCA8"
            strokeOpacity={0.55}
            strokeWidth={1.2}
          />

          {/* Filigree notches on the long edges */}
          <Rect x={notch + 12} y={3} width={16} height={1} fill="#3A2E17" opacity={0.4} />
          <Rect x={width - notch - 28} y={3} width={16} height={1} fill="#3A2E17" opacity={0.4} />
          <Rect x={notch + 12} y={height - 4} width={16} height={1} fill="#3A2E17" opacity={0.4} />
          <Rect x={width - notch - 28} y={height - 4} width={16} height={1} fill="#3A2E17" opacity={0.4} />
        </Svg>
      ) : null}

      {/* Diamonds at both ends, on top of the plaque */}
      <View style={styles.diamondLeft} pointerEvents="none">
        <Diamond color="#4A3A1C" />
      </View>
      <View style={styles.diamondRight} pointerEvents="none">
        <Diamond color="#4A3A1C" />
      </View>

      <View style={styles.content}>
        <Ionicons
          name={icon}
          size={19}
          color="#241B0C"
          style={compactIcon ? undefined : styles.playIcon}
        />
        <Text style={styles.label}>{label}</Text>
      </View>
    </Pressable>
  );
}

function Diamond({ color }: { color: string }) {
  return (
    <Svg width={8} height={12}>
      <Polygon points="4,0 8,6 4,12 0,6" fill={color} opacity={0.75} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  press: {
    minHeight: 58,
    alignSelf: 'stretch',
    justifyContent: 'center',
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.9,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: 34,
  },
  playIcon: {
    marginLeft: 2,
  },
  label: {
    ...typography.bodyStrong,
    fontSize: 17,
    color: '#241B0C',
    letterSpacing: 1.2,
  },
  diamondLeft: {
    position: 'absolute',
    left: 16,
    top: '50%',
    marginTop: -6,
  },
  diamondRight: {
    position: 'absolute',
    right: 16,
    top: '50%',
    marginTop: -6,
  },
});
