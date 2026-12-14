import { getDatabase } from '@/db/database';
import { DEFAULT_SETTINGS, type AppSettings } from '@/models/settings';
import { THEME_IDS, type ThemeId } from '@/theme/palettes';

type SettingKey = keyof AppSettings;

const SETTING_KEYS: readonly SettingKey[] = [
  'soundEnabled',
  'hapticsEnabled',
  'partialThresholdSec',
  'lastSelectedCategoryId',
  'onboardingCompleted',
  'themeId',
  'cyberThemeUnlocked',
];

function isSettingKey(key: string): key is SettingKey {
  return (SETTING_KEYS as readonly string[]).includes(key);
}

function applySetting(settings: AppSettings, key: SettingKey, rawValue: string): void {
  let value: unknown;
  try {
    value = JSON.parse(rawValue);
  } catch {
    return;
  }

  switch (key) {
    case 'soundEnabled':
      if (typeof value === 'boolean') settings.soundEnabled = value;
      break;
    case 'hapticsEnabled':
      if (typeof value === 'boolean') settings.hapticsEnabled = value;
      break;
    case 'partialThresholdSec':
      if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
        settings.partialThresholdSec = Math.round(value);
      }
      break;
    case 'lastSelectedCategoryId':
      if (typeof value === 'string' || value === null) settings.lastSelectedCategoryId = value;
      break;
    case 'onboardingCompleted':
      if (typeof value === 'boolean') settings.onboardingCompleted = value;
      break;
    case 'themeId':
      if (typeof value === 'string' && (THEME_IDS as readonly string[]).includes(value)) {
        settings.themeId = value as ThemeId;
      }
      break;
    case 'cyberThemeUnlocked':
      if (typeof value === 'boolean') settings.cyberThemeUnlocked = value;
      break;
  }
}

export async function getAppSettings(): Promise<AppSettings> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ key: string; value: string }>(
    'SELECT key, value FROM app_settings'
  );

  const settings: AppSettings = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    if (isSettingKey(row.key)) {
      applySetting(settings, row.key, row.value);
    }
  }
  return settings;
}

export async function updateAppSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
  const db = await getDatabase();
  const now = Date.now();
  const entries = Object.entries(patch).filter(([key]) => isSettingKey(key));

  if (entries.length > 0) {
    await db.withTransactionAsync(async () => {
      for (const [key, value] of entries) {
        await db.runAsync(
          `INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)
           ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
          key,
          JSON.stringify(value),
          now
        );
      }
    });
  }

  return getAppSettings();
}

export async function setSetting<K extends SettingKey>(
  key: K,
  value: AppSettings[K]
): Promise<void> {
  await updateAppSettings({ [key]: value } as Partial<AppSettings>);
}
