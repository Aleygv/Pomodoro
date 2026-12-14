import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';

import { selectionFeedback } from '@/lib/feedback';
import { radius } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useTheme, useThemedStyles } from '@/theme/ThemeProvider';

type ToggleProps = {
  value: boolean;
  onValueChange: (value: boolean) => void;
  /** Accent used when the toggle is on, usually the category color. */
  tint?: string;
  disabled?: boolean;
  hapticsEnabled?: boolean;
  accessibilityLabel?: string;
};

const TRACK_WIDTH = 50;
const TRACK_HEIGHT = 30;
const THUMB_SIZE = 24;
const TRAVEL = TRACK_WIDTH - THUMB_SIZE - 6;

/**
 * Custom switch so the look is identical on Android, iOS and web.
 * The native `Switch` renders different colors per platform.
 */
export function Toggle({
  value,
  onValueChange,
  tint,
  disabled = false,
  hapticsEnabled = true,
  accessibilityLabel,
}: ToggleProps) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const accent = tint ?? theme.accent;
  const [progress] = useState(() => new Animated.Value(value ? 1 : 0));

  useEffect(() => {
    Animated.timing(progress, {
      toValue: value ? 1 : 0,
      duration: 160,
      useNativeDriver: false,
    }).start();
  }, [progress, value]);

  const translateX = progress.interpolate({ inputRange: [0, 1], outputRange: [3, 3 + TRAVEL] });
  const trackColor = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [theme.surfaceElevated, accent],
  });

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      hitSlop={8}
      onPress={() => {
        selectionFeedback(hapticsEnabled);
        onValueChange(!value);
      }}
      style={disabled && styles.disabled}>
      <Animated.View style={[styles.track, { backgroundColor: trackColor }]}>
        <Animated.View style={[styles.thumb, { transform: [{ translateX }] }]} />
      </Animated.View>
    </Pressable>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    track: {
      width: TRACK_WIDTH,
      height: TRACK_HEIGHT,
      borderRadius: colors.hud ? 2 : radius.pill,
      justifyContent: 'center',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.hud ? colors.hairlineStrong : colors.hairlineStrong,
    },
    thumb: {
      width: colors.hud ? THUMB_SIZE - 8 : THUMB_SIZE,
      height: colors.hud ? TRACK_HEIGHT - 8 : THUMB_SIZE,
      borderRadius: colors.hud ? 1 : THUMB_SIZE / 2,
      backgroundColor: colors.hud ? colors.textPrimary : '#FFFFFF',
      shadowColor: colors.hud ? colors.glow : '#000000',
      shadowOpacity: colors.hud ? colors.glowOpacity : 0.35,
      shadowRadius: colors.hud ? 8 : 4,
      shadowOffset: { width: 0, height: colors.hud ? 0 : 1 },
      elevation: 2,
    },
    disabled: {
      opacity: 0.4,
    },
  });
