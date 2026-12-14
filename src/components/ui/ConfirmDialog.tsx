import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { spacing, typography } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useThemedStyles } from '@/theme/ThemeProvider';

type DialogAction = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  tint?: string;
};

type ConfirmDialogProps = {
  visible: boolean;
  title: string;
  message?: string;
  /** Buttons are laid out vertically, the last one is the main action. */
  actions: DialogAction[];
  onDismiss: () => void;
};

/**
 * Custom dialog instead of `Alert.alert`: React Native Web does not render
 * `Alert` at all, and the native one ignores the app palette.
 */
export function ConfirmDialog({ visible, title, message, actions, onDismiss }: ConfirmDialogProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onDismiss}>
      <View style={styles.container}>
        {/* Sibling of the card, not a parent: Pressable must not nest Pressables. */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onDismiss}
          accessibilityRole="button"
          accessibilityLabel="Закрыть диалог"
        />

        <View style={styles.card}>
          <Text style={styles.title}>{title}</Text>
          {message ? <Text style={styles.message}>{message}</Text> : null}

          <View style={styles.actions}>
            {actions.map((action) => (
              <Button
                key={action.label}
                label={action.label}
                variant={action.variant ?? 'secondary'}
                tint={action.tint}
                onPress={action.onPress}
              />
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.scrim,
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.xl,
    },
    card: {
      width: '100%',
      maxWidth: 420,
      backgroundColor: colors.surfaceElevated,
      borderRadius: colors.cardRadius + 6,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.hairlineStrong,
      padding: spacing.xl,
      gap: spacing.md,
    },
    title: {
      ...typography.sectionTitle,
      color: colors.textPrimary,
    },
    message: {
      ...typography.body,
      color: colors.textSecondary,
    },
    actions: {
      gap: spacing.sm,
      marginTop: spacing.sm,
    },
  });
