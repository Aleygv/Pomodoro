import { useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import {
  Animated,
  Easing,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useThemedStyles } from '@/theme/ThemeProvider';

type BottomSheetProps = PropsWithChildren<{
  visible: boolean;
  onClose: () => void;
  /** Share of the screen height the sheet takes. Spec: 45–60%. */
  heightRatio?: number;
}>;

const DISMISS_DISTANCE = 96;
const DISMISS_VELOCITY = 0.55;
const CLOSE_DURATION = 200;

/**
 * Modal bottom sheet that closes on backdrop tap or a downward swipe.
 * Uses RN Animated + PanResponder so behaviour is identical on every platform.
 */
export function BottomSheet({ visible, onClose, heightRatio = 0.56, children }: BottomSheetProps) {
  const styles = useThemedStyles(createStyles);
  const { height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sheetHeight = Math.round(windowHeight * heightRatio);

  const [translateY] = useState(() => new Animated.Value(sheetHeight));

  useEffect(() => {
    if (!visible) {
      return;
    }
    translateY.setValue(sheetHeight);
    Animated.spring(translateY, {
      toValue: 0,
      useNativeDriver: true,
      damping: 24,
      stiffness: 240,
      mass: 0.9,
    }).start();
  }, [sheetHeight, translateY, visible]);

  const close = useMemo(() => {
    return () => {
      Animated.timing(translateY, {
        toValue: sheetHeight,
        duration: CLOSE_DURATION,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          onClose();
        }
      });
    };
  }, [onClose, sheetHeight, translateY]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          gesture.dy > 4 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onPanResponderMove: (_, gesture) => {
          if (gesture.dy > 0) {
            translateY.setValue(gesture.dy);
          }
        },
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dy > DISMISS_DISTANCE || gesture.vy > DISMISS_VELOCITY) {
            close();
            return;
          }
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
            damping: 24,
            stiffness: 240,
          }).start();
        },
        onPanResponderTerminate: () => {
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
            damping: 24,
            stiffness: 240,
          }).start();
        },
      }),
    [close, translateY]
  );

  const backdropOpacity = translateY.interpolate({
    inputRange: [0, Math.max(1, sheetHeight)],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={close}>
      <View style={styles.root}>
        <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]} />
        {/* Only the area above the sheet is tappable, so it cannot swallow sheet presses. */}
        <Pressable
          style={[styles.backdropPress, { bottom: sheetHeight }]}
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel="Закрыть детали дня"
        />

        <Animated.View
          style={[
            styles.sheet,
            { height: sheetHeight, paddingBottom: insets.bottom, transform: [{ translateY }] },
          ]}>
          <View {...panResponder.panHandlers} style={styles.handleArea}>
            <View style={styles.handle} />
          </View>
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    root: {
      flex: 1,
      justifyContent: 'flex-end',
    },
    backdrop: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: colors.scrim,
    },
    backdropPress: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
    },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: colors.cardRadius + 8,
      borderTopRightRadius: colors.cardRadius + 8,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: colors.hairlineStrong,
      overflow: 'hidden',
    },
    handleArea: {
      paddingTop: spacing.md,
      paddingBottom: spacing.sm,
      alignItems: 'center',
    },
    handle: {
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.hairlineStrong,
    },
  });
