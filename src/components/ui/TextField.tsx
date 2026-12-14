import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { spacing, typography, withAlpha } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useTheme, useThemedStyles } from '@/theme/ThemeProvider';

type TextFieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  error?: string;
  helper?: string;
  /** Renders the value in a monospace font, useful for hex codes. */
  mono?: boolean;
};

export function TextField({
  label,
  error,
  helper,
  mono = false,
  ...inputProps
}: TextFieldProps) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...inputProps}
        placeholderTextColor={theme.textTertiary}
        selectionColor={theme.accent}
        style={[
          styles.input,
          mono && styles.mono,
          !!error && styles.inputError,
          inputProps.multiline && styles.multiline,
        ]}
      />
      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : helper ? (
        <Text style={styles.helper}>{helper}</Text>
      ) : null}
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    container: {
      gap: spacing.sm,
    },
    label: {
      ...typography.label,
      color: colors.textTertiary,
    },
    input: {
      minHeight: 50,
      borderRadius: colors.buttonRadius,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.hairlineStrong,
      backgroundColor: colors.surfaceSunken,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      color: colors.textPrimary,
      ...typography.body,
    },
    mono: {
      ...typography.mono,
      letterSpacing: 1,
    },
    multiline: {
      minHeight: 88,
      textAlignVertical: 'top',
    },
    inputError: {
      borderColor: withAlpha(colors.danger, 0.6),
    },
    error: {
      ...typography.caption,
      color: colors.danger,
    },
    helper: {
      ...typography.caption,
      color: colors.textTertiary,
    },
  });
