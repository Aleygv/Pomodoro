import { getDatabase } from '@/db/database';
import type { TimerState } from '@/models/timer';

const TIMER_KEY = 'activeTimer';

/** A persisted timer plus the wall clock at the moment of writing. */
type PersistedTimer = {
  state: TimerState;
  savedAt: number;
};

export async function loadTimerState(): Promise<TimerState | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_settings WHERE key = ?',
    TIMER_KEY
  );
  if (!row) {
    return null;
  }
  try {
    const parsed = JSON.parse(row.value) as PersistedTimer;
    if (!parsed?.state || typeof parsed.state.categoryId !== 'string') {
      return null;
    }
    return parsed.state;
  } catch {
    return null;
  }
}

export async function saveTimerState(state: TimerState | null): Promise<void> {
  const db = await getDatabase();
  if (!state) {
    await db.runAsync('DELETE FROM app_settings WHERE key = ?', TIMER_KEY);
    return;
  }
  const payload: PersistedTimer = { state, savedAt: Date.now() };
  await db.runAsync(
    `INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    TIMER_KEY,
    JSON.stringify(payload),
    Date.now()
  );
}
