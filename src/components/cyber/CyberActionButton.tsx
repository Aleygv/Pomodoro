import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ChamferShape, HatchMarks } from '@/components/cyber/ChamferShape';
import { spacing, typography } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

type CyberActionButtonProps = {
  label: string;
  onPress: () => void;
  icon: keyof typeof Ionicons.glyphMap;
  /** Button fill, usually the theme's action accent. */
  fill: string;
  /** Text/icon colour on the fill. */
  textColor: string;
  /** Micro label printed under the button, e.g. "SYS_ACTIVATE // 01". */
  subLabel?: string;
  accessibilityLabel?: string;
  disabled?: boolean;
  /** Show the pause glyph without the play offset. */
  compactIcon?: boolean;
};

/**
 * The big chamfered action button from the Cyberpunk reference: cut corners,
 * hatched edges, a neon border and a telemetry line underneath.
 *
 * Falls back to the plain themed button styling in non-HUD themes because the
 * caller only uses this component when `theme.hud` is true.
 */
export function CyberActionButton({
  label,
  onPress,
  icon,
  fill,
  textColor,
  subLabel,
  accessibilityLabel,
  disabled = false,
  compactIcon = false,
}: CyberActionButtonProps) {
  const theme = useTheme();

  return (
    <View style={styles.wrapper}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.press,
          {
            shadowColor: theme.glow,
            shadowOpacity: pressed ? theme.glowOpacity * 0.6 : theme.glowOpacity,
          },
          pressed && styles.pressed,
        ]}>
        <ChamferShape
          fill={fill}
          stroke={theme.textPrimary}
          strokeWidth={1.5}
          cut={12}
          style={styles.shape}
          contentStyle={styles.shapeContent}>
          <View style={styles.hatchLeft} pointerEvents="none">
            <HatchMarks color={textColor} opacity={0.42} />
          </View>

          <View style={styles.content}>
            <Ionicons
              name={icon}
              size={20}
              color={textColor}
              style={compactIcon ? undefined : styles.playIcon}
            />
            <Text style={[styles.label, { color: textColor }]}>{label}</Text>
          </View>

          <View style={styles.hatchRight} pointerEvents="none">
            <HatchMarks color={textColor} opacity={0.42} mirror />
          </View>
        </ChamferShape>
      </Pressable>

      {subLabel ? (
        <View style={styles.subRow} pointerEvents="none">
          <View style={[styles.subTick, { backgroundColor: theme.accent }]} />
          <View style={[styles.subLine, { backgroundColor: theme.hairlineStrong }]} />
          <Text style={[styles.subText, { color: theme.accentSecondary }]}>{subLabel}</Text>
          <View style={[styles.subLine, { backgroundColor: theme.hairlineStrong }]} />
          <View style={[styles.subTick, { backgroundColor: theme.accentSecondary }]} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignSelf: 'stretch',
    gap: 5,
  },
  press: {
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
  shape: {
    minHeight: 60,
    justifyContent: 'center',
  },
  shapeContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  hatchLeft: {
    position: 'absolute',
    left: 12,
  },
  hatchRight: {
    position: 'absolute',
    right: 12,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  playIcon: {
    marginLeft: 2,
  },
  label: {
    ...typography.bodyStrong,
    fontSize: 17,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 4,
  },
  subTick: {
    width: 10,
    height: 2,
    opacity: 0.9,
  },
  subLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  subText: {
    fontSize: 8,
    letterSpacing: 1.4,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.85,
  },
});
