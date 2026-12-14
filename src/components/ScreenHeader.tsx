import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CyberWatermark } from '@/components/cyber/CyberWatermark';
import { HoloFlicker } from '@/components/cyber/HoloFlicker';
import { spacing, typography, withAlpha } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useTheme, useThemedStyles } from '@/theme/ThemeProvider';

type ScreenHeaderProps = {
  title: string;
  subtitle?: string;
  accessory?: ReactNode;
};

export function ScreenHeader({ title, subtitle, accessory }: ScreenHeaderProps) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.container}>
      <View style={styles.textBlock}>
        <Text
          style={[styles.title, theme.hud && styles.titleHud, theme.ornate && styles.titleOrnate]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}>
          {title}
        </Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>

      {theme.watermark ? (
        <HoloFlicker>
          <CyberWatermark />
        </HoloFlicker>
      ) : (
        accessory
      )}
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: spacing.md,
      paddingTop: spacing.lg,
      paddingBottom: spacing.xl,
    },
    textBlock: {
      flex: 1,
      flexShrink: 1,
      gap: spacing.xs,
    },
    title: {
      ...typography.title,
      color: colors.textPrimary,
    },
    titleOrnate: {
      fontFamily: colors.timerFont,
      fontWeight: '600',
      letterSpacing: 0.6,
      color: colors.accentTertiary,
    },
    titleHud: {
      letterSpacing: -0.2,
      textShadowColor: withAlpha(colors.accentSecondary, 0.35),
      textShadowRadius: 12,
      textShadowOffset: { width: 0, height: 0 },
    },
    subtitle: {
      ...typography.caption,
      color: colors.textSecondary,
    },
  });
