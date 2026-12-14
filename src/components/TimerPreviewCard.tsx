import { Image } from 'expo-image';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { formatClock } from '@/lib/time';
import { spacing, typography } from '@/theme';
import { resolveSurface } from '@/theme/contrast';
import type { Palette } from '@/theme/palettes';
import { useThemedStyles } from '@/theme/ThemeProvider';

type TimerPreviewCardProps = {
  colorHex: string;
  backgroundImagePath: string | null;
  overlayOpacity: number;
  /** Average brightness of the photo, drives the text tone. */
  backgroundLuminance?: number | null;
  workDurationSec: number;
  categoryName: string;
  cyclesCount: number;
  statusLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * Mirrors the real timer screen: the photo is stretched with `cover`, a black
 * scrim sits on top, and the text tone follows the photo's brightness so it
 * stays readable on light images.
 */
export function TimerPreviewCard({
  colorHex,
  backgroundImagePath,
  overlayOpacity,
  backgroundLuminance = null,
  workDurationSec,
  categoryName,
  cyclesCount,
  statusLabel = 'Фокус',
  style,
}: TimerPreviewCardProps) {
  const styles = useThemedStyles(createStyles);
  const surface = backgroundImagePath
    ? resolveSurface(backgroundLuminance, overlayOpacity)
    : resolveSurface(undefined, overlayOpacity);

  return (
    <View style={[styles.card, style]}>
      {backgroundImagePath ? (
        <Image
          source={{ uri: backgroundImagePath }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={180}
          accessible={false}
        />
      ) : null}

      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: `rgba(0, 0, 0, ${surface.scrimOpacity})` },
        ]}
      />

      <View style={styles.content}>
        <Text style={[styles.status, { color: colorHex }]}>{statusLabel.toUpperCase()}</Text>

        <Text style={[styles.clock, { color: surface.textPrimary }]}>
          {formatClock(workDurationSec)}
        </Text>

        <View style={styles.meta}>
          <View style={[styles.dot, { backgroundColor: colorHex }]} />
          <Text style={[styles.categoryName, { color: surface.textPrimary }]} numberOfLines={1}>
            {categoryName || 'Без названия'}
          </Text>
        </View>

        <View style={styles.cycles}>
          {Array.from({ length: Math.min(cyclesCount, 10) }, (_, index) => (
            <View
              key={index}
              style={[
                styles.cycleDot,
                index === 0
                  ? { backgroundColor: colorHex, borderColor: colorHex }
                  : { backgroundColor: 'transparent', borderColor: surface.hairlineStrong },
              ]}
            />
          ))}
        </View>
      </View>

      <Text style={[styles.hint, { color: surface.textTertiary }]}>
        {backgroundImagePath
          ? `Оверлей ${Math.round(surface.scrimOpacity * 100)}% · ${
              surface.tone === 'on-light' ? 'тёмный текст' : 'светлый текст'
            }`
          : 'Без фото — чистый чёрный'}
      </Text>
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    card: {
      height: 236,
      borderRadius: colors.cardRadius + 6,
      overflow: 'hidden',
      backgroundColor: '#000000',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.hairline,
    },
    content: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
    },
    status: {
      ...typography.label,
      letterSpacing: 2,
    },
    clock: {
      fontSize: 62,
      lineHeight: 70,
      fontWeight: '200',
      letterSpacing: -2,
      fontVariant: ['tabular-nums'],
    },
    meta: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: 4,
    },
    categoryName: {
      ...typography.bodyStrong,
      maxWidth: 220,
    },
    cycles: {
      flexDirection: 'row',
      gap: 6,
      marginTop: spacing.xs,
    },
    cycleDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      borderWidth: 1,
    },
    hint: {
      ...typography.caption,
      textAlign: 'center',
      paddingBottom: spacing.md,
    },
  });
