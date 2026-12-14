import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';

/**
 * Top-right telemetry block: Arasaka-style logo, corporate line and a log path.
 * Only rendered by themes that declare a `watermark`.
 */
export function CyberWatermark() {
  const theme = useTheme();
  const watermark = theme.watermark;

  if (!watermark) {
    return null;
  }

  return (
    <View pointerEvents="none" style={styles.root} accessibilityElementsHidden>
      <View style={styles.logoWrap}>
        <Svg width={22} height={22} viewBox="0 0 26 26">
          <Circle cx={13} cy={13} r={11.5} stroke={theme.accent} strokeWidth={1.6} fill="none" />
          {/* Simplified Arasaka-style glyph: trunk with three lobes. */}
          <Path
            d="M13 7.5 C13 7.5 10.5 9 10.5 11.2 C10.5 12.6 11.6 13.4 13 13.4 C14.4 13.4 15.5 12.6 15.5 11.2 C15.5 9 13 7.5 13 7.5 Z"
            fill={theme.accent}
            fillOpacity={0.9}
          />
          <Path
            d="M9.2 13.6 C9.2 13.6 6.4 14.6 6.4 16.6 C6.4 18 7.6 18.9 8.9 18.9 C10.2 18.9 11.2 18 11.2 16.6"
            fill={theme.accent}
            fillOpacity={0.75}
          />
          <Path
            d="M16.8 13.6 C16.8 13.6 19.6 14.6 19.6 16.6 C19.6 18 18.4 18.9 17.1 18.9 C15.8 18.9 14.8 18 14.8 16.6"
            fill={theme.accent}
            fillOpacity={0.75}
          />
        </Svg>
      </View>

      {/*
        Stacked, not inline: on a 375 dp phone the single line
        "ARASAKA // CORP_TELEMETRY" squeezed the screen title until it wrapped
        mid-word ("Настройк / и").
      */}
      <View style={styles.textBlock}>
        <Text style={[styles.title, { color: theme.accent }]} numberOfLines={1}>
          {watermark.title.split('//')[0].trim()}
        </Text>
        <Text style={[styles.line, { color: theme.textTertiary }]} numberOfLines={1}>
          {watermark.title.split('//')[1]?.trim() ?? ''}
        </Text>
        <Text style={[styles.subtitle, { color: theme.textTertiary }]} numberOfLines={1}>
          {watermark.subtitle}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    opacity: 0.9,
    flexShrink: 0,
  },
  logoWrap: {
    opacity: 0.95,
  },
  textBlock: {
    alignItems: 'flex-start',
    gap: 1,
  },
  title: {
    fontSize: 8,
    letterSpacing: 0.7,
    fontWeight: '700',
  },
  line: {
    fontSize: 6.5,
    letterSpacing: 0.5,
    fontWeight: '600',
  },
  subtitle: {
    fontSize: 6,
    letterSpacing: 0.4,
  },
});
