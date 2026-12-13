import { StyleSheet, Text, View } from 'react-native';

import { Toggle } from '@/components/ui/Toggle';
import { colors, spacing, typography } from '@/theme';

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
  tint = colors.accent,
  hapticsEnabled = true,
}: SwitchRowProps) {
  return (
    <View style={styles.row}>
      <View style={styles.textBlock}>
        <Text style={styles.label}>{label}</Text>
        {helper ? <Text style={styles.helper}>{helper}</Text> : null}
      </View>
      <Toggle
        value={value}
        onValueChange={onValueChange}
        tint={tint}
        hapticsEnabled={hapticsEnabled}
        accessibilityLabel={label}
      />
    </View>
  );
}

const styles = StyleSheet.create({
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
