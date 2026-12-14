import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TimerPreviewCard } from '@/components/TimerPreviewCard';
import { Button } from '@/components/ui/Button';
import { ColorPaletteField } from '@/components/ui/ColorPaletteField';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SliderField } from '@/components/ui/SliderField';
import { StepperField } from '@/components/ui/StepperField';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { TextField } from '@/components/ui/TextField';
import {
  deleteCategory,
  getNextSortOrder,
  insertCategory,
  updateCategory,
} from '@/db/repositories/categories';
import { deleteBackgroundImage, importBackgroundImage } from '@/lib/backgrounds';
import { measureImageLuminance } from '@/lib/imageBrightness';
import { successFeedback, tapFeedback, warningFeedback } from '@/lib/feedback';
import { formatDuration } from '@/lib/time';
import {
  CATEGORY_LIMITS,
  OVERLAY_OPACITY_MAX,
  OVERLAY_OPACITY_MIN,
  categoryToInput,
  emptyCategoryInput,
  hasCategoryInputErrors,
  inputToCategory,
  validateCategoryInput,
  type CategoryInput,
  type CategoryInputErrors,
} from '@/models/category';
import { useCategories } from '@/store/categories';
import { useSettings } from '@/store/settings';
import { useToast } from '@/store/toast';
import { isValidHexColor, normalizeHexColor, radius, spacing, typography } from '@/theme';
import type { Palette } from '@/theme/palettes';
import { useTheme, useThemedStyles } from '@/theme/ThemeProvider';

type DialogState =
  | { kind: 'none' }
  | { kind: 'delete' }
  | { kind: 'error'; title: string; message: string };

export default function CategoryFormScreen() {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = !id || id === 'new';

  const { getCategory, refresh } = useCategories();
  const { settings } = useSettings();
  const { showToast } = useToast();
  const insets = useSafeAreaInsets();

  const existing = isNew ? null : getCategory(id);

  const [input, setInput] = useState<CategoryInput>(() =>
    existing ? categoryToInput(existing) : emptyCategoryInput()
  );
  const [errors, setErrors] = useState<CategoryInputErrors>({});
  const [saving, setSaving] = useState(false);
  const [pickerBusy, setPickerBusy] = useState(false);
  const [dialog, setDialog] = useState<DialogState>({ kind: 'none' });
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  /** Image copied into the app directory but not persisted in the database yet. */
  const pendingImageRef = useRef<string | null>(null);
  const originalImageRef = useRef<string | null>(existing?.backgroundImagePath ?? null);

  useEffect(() => {
    return () => {
      if (pendingImageRef.current) {
        deleteBackgroundImage(pendingImageRef.current);
        pendingImageRef.current = null;
      }
    };
  }, []);

  const update = <K extends keyof CategoryInput>(key: K, value: CategoryInput[K]) => {
    setInput((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const seriesDuration = useMemo(() => {
    const work = input.workDurationMin * 60 * input.cyclesCount;
    const breaks = input.shortBreakMin * 60 * Math.max(0, input.cyclesCount - 1);
    const longBreak = input.longBreakMin ? input.longBreakMin * 60 : 0;
    return work + breaks + longBreak;
  }, [input.workDurationMin, input.shortBreakMin, input.longBreakMin, input.cyclesCount]);

  const pickImage = async () => {
    try {
      setPickerBusy(true);
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [9, 16],
        quality: 0.85,
      });

      if (result.canceled || !result.assets[0]) {
        return;
      }

      const stored = await importBackgroundImage(result.assets[0].uri);
      if (pendingImageRef.current) {
        deleteBackgroundImage(pendingImageRef.current);
      }
      pendingImageRef.current = stored;
      update('backgroundImagePath', stored);

      // Measure brightness right away so the live preview already shows the
      // correct text tone.
      const luminance = await measureImageLuminance(stored);
      update('backgroundLuminance', luminance);

      tapFeedback(settings.hapticsEnabled);
    } catch (error) {
      setDialog({
        kind: 'error',
        title: 'Не удалось загрузить фото',
        message:
          error instanceof Error ? error.message : 'Попробуйте выбрать другое изображение.',
      });
    } finally {
      setPickerBusy(false);
    }
  };

  const removeImage = () => {
    if (pendingImageRef.current) {
      deleteBackgroundImage(pendingImageRef.current);
      pendingImageRef.current = null;
    }
    update('backgroundImagePath', null);
    update('backgroundLuminance', null);
  };

  const handleSave = async () => {
    const normalized: CategoryInput = {
      ...input,
      name: input.name.trim(),
      colorHex: isValidHexColor(input.colorHex)
        ? normalizeHexColor(input.colorHex)
        : input.colorHex.trim(),
    };

    const nextErrors = validateCategoryInput(normalized);
    if (hasCategoryInputErrors(nextErrors)) {
      setErrors(nextErrors);
      warningFeedback(settings.hapticsEnabled);
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }

    try {
      setSaving(true);

      if (existing) {
        const updated = inputToCategory(normalized, {
          id: existing.id,
          createdAt: existing.createdAt,
          sortOrder: existing.sortOrder,
        });
        await updateCategory(updated);
        if (originalImageRef.current && originalImageRef.current !== updated.backgroundImagePath) {
          deleteBackgroundImage(originalImageRef.current);
        }
      } else {
        const created = inputToCategory(normalized, { sortOrder: await getNextSortOrder() });
        await insertCategory(created);
      }

      pendingImageRef.current = null;
      await refresh();
      successFeedback(settings.hapticsEnabled);
      router.back();
    } catch (error) {
      setDialog({
        kind: 'error',
        title: 'Не удалось сохранить',
        message: error instanceof Error ? error.message : 'Повторите попытку.',
      });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!existing) {
      return;
    }
    setDialog({ kind: 'none' });
    try {
      await deleteCategory(existing.id);
      deleteBackgroundImage(existing.backgroundImagePath);
      await refresh();
      showToast('Категория удалена');
      router.back();
    } catch (error) {
      setDialog({
        kind: 'error',
        title: 'Не удалось удалить',
        message: error instanceof Error ? error.message : 'Повторите попытку.',
      });
    }
  };

  const overlayDisabled = !input.backgroundImagePath;

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Закрыть"
          onPress={() => router.back()}
          hitSlop={8}
          style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}>
          <Ionicons name="close" size={22} color={theme.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>{isNew ? 'Новая категория' : 'Категория'}</Text>
        <View style={styles.headerButton} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={insets.top + 44}>
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxxl }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <TimerPreviewCard
            colorHex={isValidHexColor(input.colorHex) ? input.colorHex : theme.accent}
            backgroundImagePath={input.backgroundImagePath}
            overlayOpacity={input.overlayOpacity}
            backgroundLuminance={input.backgroundLuminance}
            workDurationSec={input.workDurationMin * 60}
            categoryName={input.name}
            cyclesCount={input.cyclesCount}
          />

          <View>
            <SectionHeader title="Основное" />
            <View style={styles.panel}>
              <TextField
                label="Название"
                value={input.name}
                onChangeText={(value) => update('name', value)}
                placeholder="Например, Программирование"
                maxLength={CATEGORY_LIMITS.nameMaxLength}
                error={errors.name}
                returnKeyType="done"
              />

              <View style={styles.divider} />

              <ColorPaletteField
                label="Цвет категории"
                value={input.colorHex}
                onChange={(hex) => update('colorHex', hex)}
                hapticsEnabled={settings.hapticsEnabled}
              />

              <TextField
                label="Свой HEX-код"
                value={input.colorHex}
                onChangeText={(value) => update('colorHex', value)}
                onBlur={() => {
                  if (isValidHexColor(input.colorHex)) {
                    update('colorHex', normalizeHexColor(input.colorHex));
                  }
                }}
                placeholder="#FF6B4A"
                maxLength={7}
                autoCapitalize="characters"
                autoCorrect={false}
                mono
                error={errors.colorHex}
              />
            </View>
          </View>

          <View>
            <SectionHeader title="Интервалы" />
            <View style={styles.panel}>
              <StepperField
                label="Рабочий интервал"
                value={input.workDurationMin}
                min={CATEGORY_LIMITS.workMinutes.min}
                max={CATEGORY_LIMITS.workMinutes.max}
                step={5}
                unit="мин"
                onChange={(value) => update('workDurationMin', value)}
                error={errors.workDurationMin}
                hapticsEnabled={settings.hapticsEnabled}
              />

              <View style={styles.divider} />

              <StepperField
                label="Короткий перерыв"
                value={input.shortBreakMin}
                min={CATEGORY_LIMITS.shortBreakMinutes.min}
                max={CATEGORY_LIMITS.shortBreakMinutes.max}
                step={1}
                unit="мин"
                onChange={(value) => update('shortBreakMin', value)}
                error={errors.shortBreakMin}
                hapticsEnabled={settings.hapticsEnabled}
              />

              <View style={styles.divider} />

              <StepperField
                label="Помидоров в серии"
                value={input.cyclesCount}
                min={CATEGORY_LIMITS.cyclesCount.min}
                max={CATEGORY_LIMITS.cyclesCount.max}
                step={1}
                unit="шт"
                onChange={(value) => update('cyclesCount', value)}
                error={errors.cyclesCount}
                hapticsEnabled={settings.hapticsEnabled}
              />

              <View style={styles.divider} />

              <SwitchRow
                label="Длинный перерыв"
                helper="После завершения всей серии"
                value={input.longBreakMin !== null}
                onValueChange={(enabled) =>
                  update('longBreakMin', enabled ? (input.longBreakMin ?? 15) : null)
                }
                tint={isValidHexColor(input.colorHex) ? input.colorHex : theme.accent}
                hapticsEnabled={settings.hapticsEnabled}
              />

              {input.longBreakMin !== null ? (
                <StepperField
                  label="Длительность длинного перерыва"
                  value={input.longBreakMin}
                  min={CATEGORY_LIMITS.longBreakMinutes.min}
                  max={CATEGORY_LIMITS.longBreakMinutes.max}
                  step={5}
                  unit="мин"
                  onChange={(value) => update('longBreakMin', value)}
                  error={errors.longBreakMin}
                  hapticsEnabled={settings.hapticsEnabled}
                />
              ) : null}

              <Text style={styles.seriesHint}>
                Полная серия ≈ {formatDuration(seriesDuration)}
              </Text>
            </View>
          </View>

          <View>
            <SectionHeader title="Фон таймера" />
            <View style={styles.panel}>
              <View style={styles.backgroundRow}>
                <View style={styles.thumbFrame}>
                  {input.backgroundImagePath ? (
                    <Image
                      source={{ uri: input.backgroundImagePath }}
                      style={styles.thumb}
                      contentFit="cover"
                      accessible={false}
                    />
                  ) : (
                    <View style={styles.thumbPlaceholder}>
                      <Ionicons name="image-outline" size={22} color={theme.textTertiary} />
                      <Text style={styles.thumbPlaceholderText}>Чёрный</Text>
                    </View>
                  )}
                </View>

                <View style={styles.backgroundActions}>
                  <Button
                    label={pickerBusy ? 'Загрузка…' : 'Выбрать фото'}
                    variant="secondary"
                    onPress={() => void pickImage()}
                    disabled={pickerBusy}
                    hapticsEnabled={settings.hapticsEnabled}
                    style={styles.smallButton}
                  />
                  {input.backgroundImagePath ? (
                    <Button
                      label="Удалить фото"
                      variant="ghost"
                      onPress={removeImage}
                      hapticsEnabled={settings.hapticsEnabled}
                      style={styles.smallButton}
                    />
                  ) : null}
                </View>
              </View>

              <View style={styles.divider} />

              <SliderField
                label="Затемнение"
                helper={
                  overlayDisabled
                    ? 'Появится после загрузки фото'
                    : 'Чем выше значение, тем контрастнее цифры таймера'
                }
                value={input.overlayOpacity}
                minimumValue={OVERLAY_OPACITY_MIN}
                maximumValue={OVERLAY_OPACITY_MAX}
                step={0.01}
                formatValue={(value) => `${Math.round(value * 100)}%`}
                onChange={(value) => update('overlayOpacity', Number(value.toFixed(2)))}
                tint={isValidHexColor(input.colorHex) ? input.colorHex : theme.accent}
                disabled={overlayDisabled}
              />
              {errors.overlayOpacity ? (
                <Text style={styles.errorText}>{errors.overlayOpacity}</Text>
              ) : null}
            </View>
          </View>

          <Button
            label={saving ? 'Сохранение…' : 'Сохранить'}
            variant="primary"
            tint={isValidHexColor(input.colorHex) ? input.colorHex : theme.accent}
            onPress={() => void handleSave()}
            disabled={saving}
            hapticsEnabled={settings.hapticsEnabled}
          />

          {existing ? (
            <Button
              label="Удалить категорию"
              variant="danger"
              onPress={() => setDialog({ kind: 'delete' })}
              hapticsEnabled={settings.hapticsEnabled}
            />
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>

      <ConfirmDialog
        visible={dialog.kind === 'delete'}
        title="Удалить категорию?"
        message={`«${existing?.name ?? ''}» и вся её история сессий будут удалены безвозвратно.`}
        actions={[
          { label: 'Отмена', onPress: () => setDialog({ kind: 'none' }) },
          { label: 'Удалить', variant: 'danger', onPress: () => void confirmDelete() },
        ]}
        onDismiss={() => setDialog({ kind: 'none' })}
      />

      <ConfirmDialog
        visible={dialog.kind === 'error'}
        title={dialog.kind === 'error' ? dialog.title : ''}
        message={dialog.kind === 'error' ? dialog.message : undefined}
        actions={[{ label: 'Понятно', onPress: () => setDialog({ kind: 'none' }) }]}
        onDismiss={() => setDialog({ kind: 'none' })}
      />
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.hairline,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  headerTitle: {
    ...typography.sectionTitle,
    color: colors.textPrimary,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    gap: spacing.xxl,
  },
  panel: {
    backgroundColor: colors.surface,
    borderRadius: colors.hud ? colors.cardRadius : radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.hairline,
  },
  seriesHint: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  backgroundRow: {
    flexDirection: 'row',
    gap: spacing.lg,
    alignItems: 'center',
  },
  thumbFrame: {
    width: 86,
    height: 116,
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairlineStrong,
    backgroundColor: colors.surfaceSunken,
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  thumbPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  thumbPlaceholderText: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  backgroundActions: {
    flex: 1,
    gap: spacing.sm,
  },
  smallButton: {
    minHeight: 46,
  },
  errorText: {
    ...typography.caption,
    color: colors.danger,
  },
});
