import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { getDatabase } from '@/db/database';
import { listCategories } from '@/db/repositories/categories';
import { getAllQuizQuestions } from '@/db/repositories/quizQuestions';
import { getAppSettings } from '@/db/repositories/settings';
import { getAllSessions } from '@/db/repositories/sessions';
import { BACKUP_FORMAT, BACKUP_VERSION, validateBackup, type BackupDocument } from '@/lib/backupSchema';
import { toDateKey } from '@/lib/date';
import { QUIZZES, type QuizQuestion } from '@/lib/quizzes';

export { BACKUP_FORMAT, BACKUP_VERSION, validateBackup } from '@/lib/backupSchema';
export type { BackupDocument } from '@/lib/backupSchema';

export type ExportResult = { ok: true; filename: string } | { ok: false; error: string };
export type ImportResult =
  | { ok: true; categories: number; sessions: number }
  | { ok: false; error: string };

export async function buildBackupDocument(): Promise<BackupDocument> {
  const [categories, sessions, settings, storedQuizzes] = await Promise.all([
    listCategories(),
    getAllSessions(),
    getAppSettings(),
    getAllQuizQuestions(),
  ]);

  // Export the effective questions: stored overrides win, bundled defaults fill
  // in the rest, so the file is always complete and editable by hand.
  const quizzes: Record<string, QuizQuestion[]> = {};
  for (const quiz of QUIZZES) {
    quizzes[quiz.themeId] = storedQuizzes[quiz.themeId] ?? quiz.questions;
  }

  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    categories,
    sessions,
    settings,
    quizzes,
  };
}

/** Writes the JSON file and hands it to the share sheet / browser download. */
export async function exportBackup(): Promise<ExportResult> {
  try {
    const document = await buildBackupDocument();
    const json = JSON.stringify(document, null, 2);
    const filename = `pomodoro-oled-${toDateKey(new Date())}.json`;

    if (Platform.OS === 'web') {
      const globalDocument = globalThis.document;
      if (!globalDocument) {
        return { ok: false, error: 'Браузер не поддерживает скачивание файлов' };
      }
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = globalDocument.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      globalDocument.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      return { ok: true, filename };
    }

    const file = new File(Paths.cache, filename);
    if (file.exists) {
      file.delete();
    }
    file.create();
    await file.write(json);

    if (!(await Sharing.isAvailableAsync())) {
      return { ok: false, error: 'Системный диалог «Поделиться» недоступен на этом устройстве' };
    }

    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      dialogTitle: 'Экспорт данных Pomodoro',
      UTI: 'public.json',
    });

    return { ok: true, filename };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Не удалось сохранить файл',
    };
  }
}

/** Opens the system file picker and returns the raw JSON text. */
export async function pickBackupText(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: 'application/json',
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled || !result.assets?.[0]) {
    return null;
  }

  const asset = result.assets[0];

  if (Platform.OS === 'web') {
    if (asset.file) {
      return await asset.file.text();
    }
    const response = await fetch(asset.uri);
    return await response.text();
  }

  return await new File(asset.uri).text();
}

/**
 * Replaces categories, sessions and settings in a single transaction.
 * The active timer is dropped because it may point at a category that no
 * longer exists after the import.
 */
export async function restoreBackup(text: string): Promise<ImportResult> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Файл не является корректным JSON' };
  }

  const validation = validateBackup(parsed);
  if (!validation.ok) {
    return { ok: false, error: validation.error };
  }

  const document = validation.document;
  const db = await getDatabase();

  try {
    await db.withTransactionAsync(async () => {
      await db.runAsync('DELETE FROM sessions');
      await db.runAsync('DELETE FROM categories');

      for (const category of document.categories) {
        await db.runAsync(
          `INSERT INTO categories (
            id, name, color_hex, work_duration_sec, short_break_sec, long_break_sec,
            cycles_count, background_image_path, overlay_opacity, background_luminance,
            created_at, updated_at, sort_order
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          category.id,
          category.name,
          category.colorHex,
          category.workDurationSec,
          category.shortBreakSec,
          category.longBreakSec,
          category.cyclesCount,
          category.backgroundImagePath,
          category.overlayOpacity,
          category.backgroundLuminance,
          category.createdAt,
          category.updatedAt,
          category.sortOrder
        );
      }

      for (const session of document.sessions) {
        await db.runAsync(
          `INSERT INTO sessions (
            id, category_id, started_at, ended_at, actual_duration_sec,
            planned_duration_sec, status, phase, date_key
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          session.id,
          session.categoryId,
          session.startedAt,
          session.endedAt,
          session.actualDurationSec,
          session.plannedDurationSec,
          session.status,
          session.phase,
          session.dateKey
        );
      }

      const now = Date.now();
      const settings = document.settings;
      const entries: [string, unknown][] = [
        ['soundEnabled', settings.soundEnabled],
        ['hapticsEnabled', settings.hapticsEnabled],
        ['partialThresholdSec', settings.partialThresholdSec],
        ['lastSelectedCategoryId', settings.lastSelectedCategoryId],
        // Restore the theme and the easter-egg unlocks. `parseSettings` has
        // already dropped unknown ids and refused a locked active theme.
        ['themeId', settings.themeId],
        ['unlockedThemeIds', settings.unlockedThemeIds],
        // Importing a backup should not re-run onboarding.
        ['onboardingCompleted', true],
      ];

      for (const [key, value] of entries) {
        await db.runAsync(
          `INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)
           ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
          key,
          JSON.stringify(value),
          now
        );
      }

      await db.runAsync('DELETE FROM app_settings WHERE key = ?', 'activeTimer');

      // Quiz questions are optional in the file: restore only the ones present
      // so an older backup does not wipe questions the user has customised.
      // Written inline (not via the repository) to stay in this transaction.
      if (document.quizzes) {
        for (const [themeId, questions] of Object.entries(document.quizzes)) {
          await db.runAsync(
            `INSERT INTO quiz_questions (theme_id, questions, updated_at) VALUES (?, ?, ?)
             ON CONFLICT(theme_id) DO UPDATE SET questions = excluded.questions, updated_at = excluded.updated_at`,
            themeId,
            JSON.stringify(questions),
            now
          );
        }
      }
    });

    return { ok: true, categories: document.categories.length, sessions: document.sessions.length };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Не удалось применить резервную копию',
    };
  }
}