import { getDatabase } from '@/db/database';
import type { Session, SessionPhase, SessionStatus, SessionWithCategory } from '@/models/session';

type SessionRow = {
  id: string;
  category_id: string;
  started_at: number;
  ended_at: number;
  actual_duration_sec: number;
  planned_duration_sec: number;
  status: SessionStatus;
  phase: SessionPhase;
  date_key: string;
};

type SessionWithCategoryRow = SessionRow & {
  category_name: string | null;
  category_color_hex: string | null;
};

const COLUMNS = `
  s.id, s.category_id, s.started_at, s.ended_at, s.actual_duration_sec,
  s.planned_duration_sec, s.status, s.phase, s.date_key
`;

function mapSession(row: SessionRow): Session {
  return {
    id: row.id,
    categoryId: row.category_id,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    actualDurationSec: row.actual_duration_sec,
    plannedDurationSec: row.planned_duration_sec,
    status: row.status,
    phase: row.phase,
    dateKey: row.date_key,
  };
}

function mapSessionWithCategory(row: SessionWithCategoryRow): SessionWithCategory {
  return {
    ...mapSession(row),
    categoryName: row.category_name ?? 'Удалённая категория',
    categoryColorHex: row.category_color_hex ?? '#5E5E66',
    categoryDeleted: row.category_color_hex === null,
  };
}

export async function insertSession(session: Session): Promise<void> {
  const db = await getDatabase();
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

export async function deleteSession(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM sessions WHERE id = ?', id);
}

/** Chronological list for the bottom sheet of a single day. */
export async function getSessionsForDateKey(dateKey: string): Promise<SessionWithCategory[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<SessionWithCategoryRow>(
    `SELECT ${COLUMNS}, c.name AS category_name, c.color_hex AS category_color_hex
     FROM sessions s
     LEFT JOIN categories c ON c.id = s.category_id
     WHERE s.date_key = ?
     ORDER BY s.started_at ASC`,
    dateKey
  );
  return rows.map(mapSessionWithCategory);
}

export type CategoryTotal = {
  categoryId: string;
  categoryName: string;
  colorHex: string;
  totalSec: number;
  sessionCount: number;
};

export type DayCategoryTotal = CategoryTotal & { dateKey: string };

/** Per-category focus totals for one day. Breaks are ignored. */
export async function getCategoryTotalsForDateKey(dateKey: string): Promise<CategoryTotal[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    category_id: string;
    category_name: string | null;
    color_hex: string | null;
    total_sec: number;
    session_count: number;
  }>(
    `SELECT s.category_id,
            c.name AS category_name,
            c.color_hex AS color_hex,
            SUM(s.actual_duration_sec) AS total_sec,
            COUNT(*) AS session_count
     FROM sessions s
     LEFT JOIN categories c ON c.id = s.category_id
     WHERE s.date_key = ? AND s.phase = 'focus'
     GROUP BY s.category_id
     ORDER BY total_sec DESC`,
    dateKey
  );

  return rows.map((row) => ({
    categoryId: row.category_id,
    categoryName: row.category_name ?? 'Удалённая категория',
    colorHex: row.color_hex ?? '#5E5E66',
    totalSec: row.total_sec,
    sessionCount: row.session_count,
  }));
}

/**
 * Aggregated focus time for a whole month (or any inclusive range), grouped by
 * day and category. Used to paint the calendar cells.
 */
export async function getDayCategoryTotals(
  startDateKey: string,
  endDateKey: string
): Promise<DayCategoryTotal[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    date_key: string;
    category_id: string;
    category_name: string | null;
    color_hex: string | null;
    total_sec: number;
    session_count: number;
  }>(
    `SELECT s.date_key,
            s.category_id,
            c.name AS category_name,
            c.color_hex AS color_hex,
            SUM(s.actual_duration_sec) AS total_sec,
            COUNT(*) AS session_count
     FROM sessions s
     LEFT JOIN categories c ON c.id = s.category_id
     WHERE s.phase = 'focus' AND s.date_key BETWEEN ? AND ?
     GROUP BY s.date_key, s.category_id
     ORDER BY s.date_key ASC, total_sec DESC`,
    startDateKey,
    endDateKey
  );

  return rows.map((row) => ({
    dateKey: row.date_key,
    categoryId: row.category_id,
    categoryName: row.category_name ?? 'Удалённая категория',
    colorHex: row.color_hex ?? '#5E5E66',
    totalSec: row.total_sec,
    sessionCount: row.session_count,
  }));
}

/** Total focus time for a day in seconds. */
export async function getFocusTotalForDateKey(dateKey: string): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ total: number | null }>(
    `SELECT SUM(actual_duration_sec) AS total FROM sessions WHERE date_key = ? AND phase = 'focus'`,
    dateKey
  );
  return row?.total ?? 0;
}

export async function getAllSessions(): Promise<Session[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<SessionRow>(
    `SELECT ${COLUMNS} FROM sessions s ORDER BY s.started_at ASC`
  );
  return rows.map(mapSession);
}

export async function countSessions(): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) AS count FROM sessions');
  return row?.count ?? 0;
}

export async function deleteAllSessions(): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM sessions');
}
