import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { CyberBackground } from '@/components/cyber/CyberBackground';
import { EldenBackground } from '@/components/elden/EldenBackground';
import { layout } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useThemedStyles } from '@/theme/ThemeProvider';

type ScreenProps = PropsWithChildren<{
  edges?: readonly Edge[];
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}>;

export function Screen({ children, edges = ['top'], style, contentStyle }: ScreenProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <SafeAreaView edges={edges} style={[styles.safeArea, style]}>
      {/* Each theme renders its own backdrop; both no-op when not active. */}
      <CyberBackground />
      <EldenBackground />
      <View style={[styles.content, contentStyle]}>{children}</View>
    </SafeAreaView>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      flex: 1,
      paddingHorizontal: layout.screenPadding,
    },
  });
