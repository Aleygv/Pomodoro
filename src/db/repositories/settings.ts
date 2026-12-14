import { getDatabase } from '@/db/database';
import { DEFAULT_SETTINGS, type AppSettings } from '@/models/settings';
import { isThemeId } from '@/theme/palettes';

type SettingKey = keyof AppSettings;

const SETTING_KEYS: readonly SettingKey[] = [
  'soundEnabled',
  'hapticsEnabled',
  'partialThresholdSec',
  'lastSelectedCategoryId',
  'onboardingCompleted',
  'themeId',
  'unlockedThemeIds',
  'quizSeedHashes',
];

/**
 * Key used by builds before the list of unlocked themes existed. Still read so
 * an upgrade keeps whatever the user had already unlocked.
 */
const LEGACY_UNLOCK_KEY = 'cyberThemeUnlocked';

function isSettingKey(key: string): key is SettingKey {
  return (SETTING_KEYS as readonly string[]).includes(key);
}

function parseValue(rawValue: string): unknown {
  try {
    return JSON.parse(rawValue);
  } catch {
    return undefined;
  }
}

function applySetting(settings: AppSettings, key: SettingKey, value: unknown): void {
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
      if (isThemeId(value)) {
        settings.themeId = value;
      }
      break;
    case 'unlockedThemeIds':
      if (Array.isArray(value)) {
        settings.unlockedThemeIds = value.filter(
          (id): id is string => typeof id === 'string' && isThemeId(id)
        );
      }
      break;
    case 'quizSeedHashes':
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        const hashes: Record<string, string> = {};
        for (const [themeId, hash] of Object.entries(value as Record<string, unknown>)) {
          if (typeof hash === 'string') {
            hashes[themeId] = hash;
          }
        }
        settings.quizSeedHashes = hashes;
      }
      break;
  }
}

export async function getAppSettings(): Promise<AppSettings> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ key: string; value: string }>(
    'SELECT key, value FROM app_settings'
  );

  const settings: AppSettings = { ...DEFAULT_SETTINGS };
  let legacyUnlocked = false;

  for (const row of rows) {
    if (row.key === LEGACY_UNLOCK_KEY) {
      legacyUnlocked = parseValue(row.value) === true;
      continue;
    }
    if (isSettingKey(row.key)) {
      applySetting(settings, row.key, parseValue(row.value));
    }
  }

  // One-way migration: the old boolean becomes a one-item list.
  if (legacyUnlocked && !settings.unlockedThemeIds.includes('cyberpunk')) {
    settings.unlockedThemeIds = [...settings.unlockedThemeIds, 'cyberpunk'];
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
