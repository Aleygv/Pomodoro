import { StyleSheet, Text, View } from 'react-native';

import { Toggle } from '@/components/ui/Toggle';
import { spacing, typography } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useTheme, useThemedStyles } from '@/theme/ThemeProvider';

type SwitchRowProps = {
  label: string;
  helper?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  tint?: string;
  hapticsEnabled?: boolean;
};

export function SwitchRow({
  label,
  helper,
  value,
  onValueChange,
  tint,
  hapticsEnabled = true,
}: SwitchRowProps) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.row}>
      <View style={styles.textBlock}>
        <Text style={styles.label}>{label}</Text>
        {helper ? <Text style={styles.helper}>{helper}</Text> : null}
      </View>
      <Toggle
        value={value}
        onValueChange={onValueChange}
        tint={tint ?? theme.accent}
        hapticsEnabled={hapticsEnabled}
        accessibilityLabel={label}
      />
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.lg,
      minHeight: 52,
    },
    textBlock: {
      flex: 1,
      gap: 2,
    },
    label: {
      ...typography.body,
      color: colors.textPrimary,
    },
    helper: {
      ...typography.caption,
      color: colors.textTertiary,
    },
  });
