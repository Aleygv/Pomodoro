import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { CyberBackground } from '@/components/cyber/CyberBackground';
import { ensureNotificationsReady } from '@/lib/notifications';
import {
  openAppNotificationSettings,
  openBatteryOptimizationSettings,
  openExactAlarmSettings,
} from '@/lib/systemSettings';
import { useSettings } from '@/store/settings';
import { useToast } from '@/store/toast';
import { radius, spacing, typography, withAlpha } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useTheme, useThemedStyles } from '@/theme/ThemeProvider';

type PermissionStatus = 'unknown' | 'granted' | 'denied';

const STEPS = [
  {
    icon: 'timer-outline' as const,
    title: 'Работайте помидорами',
    text: 'Создайте категории со своими интервалами и фоном. Таймер считает время точно, даже когда экран заблокирован.',
  },
  {
    icon: 'notifications-outline' as const,
    title: 'Уведомления об окончании',
    text: 'Разрешите уведомления — иначе не узнаете, что интервал закончился, пока не откроете приложение. На экране блокировки будут кнопки «Пауза» и «Стоп».',
  },
  {
    icon: 'battery-half-outline' as const,
    title: 'Работа в фоне',
    text: 'Android агрессивно выгружает приложения. Разрешите работу без ограничений — иначе таймер может остановиться в фоне.',
  },
];

export default function OnboardingScreen() {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const { settings, update } = useSettings();
  const { showToast } = useToast();
  const [step, setStep] = useState(0);
  const [notificationStatus, setNotificationStatus] = useState<PermissionStatus>('unknown');
  const [busy, setBusy] = useState(false);

  const packageName = Constants.expoConfig?.android?.package ?? 'com.pomodoro.oled';
  const isAndroid = Platform.OS === 'android';

  // Reflect the permission state as soon as the screen opens.
  useEffect(() => {
    void (async () => {
      try {
        const { getPermissionsAsync } = await import('expo-notifications');
        const status = await getPermissionsAsync();
        setNotificationStatus(status.granted ? 'granted' : 'denied');
      } catch {
        setNotificationStatus('denied');
      }
    })();
  }, []);

  const finish = async () => {
    await update({ onboardingCompleted: true });
    router.replace('/');
  };

  const requestNotifications = async () => {
    setBusy(true);
    try {
      const granted = await ensureNotificationsReady();
      setNotificationStatus(granted ? 'granted' : 'denied');
      if (granted) {
        showToast('Уведомления включены');
        setStep(2);
      } else {
        // Permission was refused (or permanently blocked): send the user to the
        // system screen so they can flip it manually.
        await openAppNotificationSettings(packageName);
        setStep(2);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleBattery = async () => {
    const opened = await openBatteryOptimizationSettings();
    if (!opened) {
      showToast('Не удалось открыть настройки — включите вручную');
    }
    await openExactAlarmSettings().catch(() => false);
  };

  const current = STEPS[step];

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <CyberBackground />
      <View style={styles.header}>
        <View style={styles.dots}>
          {STEPS.map((item, index) => (
            <View
              key={item.title}
              style={[styles.dot, index === step && styles.dotActive, index < step && styles.dotDone]}
            />
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Пропустить знакомство"
          onPress={() => void finish()}
          hitSlop={10}
          style={({ pressed }) => [styles.skip, pressed && styles.pressed]}>
          <Text style={styles.skipText}>Пропустить</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.iconWrap}>
          <Ionicons name={current.icon} size={44} color={theme.accent} />
        </View>

        <Text style={styles.title}>{current.title}</Text>
        <Text style={styles.text}>{current.text}</Text>

        {step === 1 ? (
          <View style={styles.statusCard}>
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor:
                    notificationStatus === 'granted' ? theme.success : theme.warning,
                },
              ]}
            />
            <Text style={styles.statusText}>
              {notificationStatus === 'granted'
                ? 'Уведомления уже разрешены'
                : notificationStatus === 'denied'
                  ? 'Сейчас уведомления запрещены'
                  : 'Проверяем…'}
            </Text>
          </View>
        ) : null}

        {step === 2 && isAndroid ? (
          <View style={styles.hintCard}>
            <Text style={styles.hintTitle}>Где это найти</Text>
            <Text style={styles.hintText}>
              Настройки → Приложения → Pomodoro OLED → Контроль активности → «Нет ограничений»,
              плюс включите «Автозапуск». На Xiaomi путь может отличаться.
            </Text>
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        {step === 0 ? (
          <Button
            label="Начать"
            variant="primary"
            onPress={() => setStep(1)}
            hapticsEnabled={settings.hapticsEnabled}
          />
        ) : step === 1 ? (
          <>
            <Button
              label={
                notificationStatus === 'granted'
                  ? 'Далее'
                  : busy
                    ? 'Запрос…'
                    : 'Разрешить уведомления'
              }
              variant="primary"
              onPress={() =>
                notificationStatus === 'granted' ? setStep(2) : void requestNotifications()
              }
              disabled={busy}
              hapticsEnabled={settings.hapticsEnabled}
            />
            <Button
              label="Не сейчас"
              variant="ghost"
              onPress={() => setStep(2)}
              hapticsEnabled={settings.hapticsEnabled}
            />
          </>
        ) : (
          <>
            <Button
              label="Открыть настройки"
              variant="primary"
              onPress={() => void handleBattery()}
              hapticsEnabled={settings.hapticsEnabled}
            />
            <Button
              label="Готово"
              variant="secondary"
              onPress={() => void finish()}
              hapticsEnabled={settings.hapticsEnabled}
            />
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    minHeight: 44,
  },
  dots: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  dot: {
    width: 24,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.hairlineStrong,
  },
  dotActive: {
    backgroundColor: colors.accent,
    width: 34,
  },
  dotDone: {
    backgroundColor: withAlpha(colors.accent, 0.45),
  },
  skip: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  skipText: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  pressed: {
    opacity: 0.6,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
    gap: spacing.lg,
  },
  iconWrap: {
    width: 84,
    height: 84,
    borderRadius: colors.hud ? colors.cardRadius : radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairlineStrong,
    alignSelf: 'center',
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.title,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  text: {
    ...typography.body,
    fontSize: 16,
    lineHeight: 24,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  hintCard: {
    gap: spacing.xs,
    padding: spacing.lg,
    borderRadius: colors.hud ? colors.cardRadius : radius.lg,
    backgroundColor: colors.surfaceSunken,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
  },
  hintTitle: {
    ...typography.label,
    color: colors.textTertiary,
  },
  hintText: {
    ...typography.caption,
    lineHeight: 19,
    color: colors.textSecondary,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
    gap: spacing.sm,
  },
});
