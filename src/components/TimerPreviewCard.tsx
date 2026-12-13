import { Image } from 'expo-image';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { formatClock } from '@/lib/time';
import { colors, radius, spacing, typography, withAlpha } from '@/theme';

type TimerPreviewCardProps = {
  colorHex: string;
  backgroundImagePath: string | null;
  overlayOpacity: number;
  workDurationSec: number;
  categoryName: string;
  cyclesCount: number;
  statusLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * Mirrors the real timer screen: the photo is stretched with `cover`, a black
 * scrim of `overlayOpacity` sits on top, and the clock stays in the category
 * accent color.
 */
export function TimerPreviewCard({
  colorHex,
  backgroundImagePath,
  overlayOpacity,
  workDurationSec,
  categoryName,
  cyclesCount,
  statusLabel = 'Фокус',
  style,
}: TimerPreviewCardProps) {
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
          { backgroundColor: `rgba(0, 0, 0, ${backgroundImagePath ? overlayOpacity : 1})` },
        ]}
      />

      <View style={styles.content}>
        <Text style={[styles.status, { color: colorHex }]}>{statusLabel.toUpperCase()}</Text>

        <Text style={styles.clock}>{formatClock(workDurationSec)}</Text>

        <View style={styles.meta}>
          <View style={[styles.dot, { backgroundColor: colorHex }]} />
          <Text style={styles.categoryName} numberOfLines={1}>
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
                  : { backgroundColor: 'transparent', borderColor: withAlpha('#FFFFFF', 0.28) },
              ]}
            />
          ))}
        </View>
      </View>

      <Text style={styles.hint}>
        {backgroundImagePath
          ? `Оверлей ${Math.round(overlayOpacity * 100)}%`
          : 'Без фото — чистый чёрный'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    height: 236,
    borderRadius: radius.xl,
    overflow: 'hidden',
    backgroundColor: colors.background,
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
    color: colors.textPrimary,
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
    color: colors.textPrimary,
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
    color: colors.textTertiary,
    textAlign: 'center',
    paddingBottom: spacing.md,
  },
});
