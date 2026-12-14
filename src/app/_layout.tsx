import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { OnboardingGate } from '@/components/OnboardingGate';
import { initializeStorage } from '@/db';
import { CategoriesProvider } from '@/store/categories';
import { SettingsProvider, useSettings } from '@/store/settings';
import { TimerProvider } from '@/store/timer';
import { ToastProvider } from '@/store/toast';
import { colors, spacing, typography } from '@/theme';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';

void SplashScreen.preventAutoHideAsync().catch(() => {
  // The splash screen may already be hidden (for example on web).
});

type BootState = { status: 'loading' } | { status: 'ready' } | { status: 'error'; message: string };

export default function RootLayout() {
  const [boot, setBoot] = useState<BootState>({ status: 'loading' });

  useEffect(() => {
    let active = true;

    initializeStorage()
      .then(() => {
        if (active) {
          setBoot({ status: 'ready' });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setBoot({
            status: 'error',
            message: error instanceof Error ? error.message : 'Не удалось открыть базу данных',
          });
        }
      })
      .finally(() => {
        void SplashScreen.hideAsync().catch(() => {});
      });

    return () => {
      active = false;
    };
  }, []);

  if (boot.status === 'error') {
    return (
      <View style={styles.boot}>
        <StatusBar style="light" />
        <Text style={styles.errorTitle}>Ошибка запуска</Text>
        <Text style={styles.errorText}>{boot.message}</Text>
      </View>
    );
  }

  if (boot.status === 'loading') {
    return (
      <View style={styles.boot}>
        <StatusBar style="light" />
        <ActivityIndicator color={colors.textSecondary} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <CategoriesProvider>
          <SettingsProvider>
            <ThemedTree />
          </SettingsProvider>
        </CategoriesProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/**
 * Sits below SettingsProvider so the persisted theme id is available before
 * anything visual renders.
 */
function ThemedTree() {
  const { settings } = useSettings();

  return (
    <ThemeProvider themeId={settings.themeId} unlockedThemeIds={settings.unlockedThemeIds}>
      <ToastProvider>
        <TimerProvider>
          <OnboardingGate />
          <ThemedStack />
        </TimerProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

function ThemedStack() {
  const theme = useTheme();

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.background },
        }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
        <Stack.Screen
          name="category/[id]"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
            gestureEnabled: true,
          }}
        />
        <Stack.Screen
          name="goal/[id]"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
            gestureEnabled: true,
          }}
        />
      </Stack>
    </>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  boot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: spacing.xxl,
    gap: spacing.md,
  },
  errorTitle: {
    ...typography.sectionTitle,
    color: colors.danger,
  },
  errorText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
