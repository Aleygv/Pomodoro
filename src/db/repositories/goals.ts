import { getDatabase } from '@/db/database';
import type { Goal, GoalStatus } from '@/models/goal';

type GoalRow = {
  id: string;
  title: string;
  category_id: string | null;
  category_name: string;
  category_color_hex: string;
  target_sec: number;
  deadline_key: string;
  created_at: number;
  completed_at: number | null;
  status: GoalStatus;
};

type GoalWithProgressRow = GoalRow & { progress_sec: number };

const COLUMNS = `
  g.id, g.title, g.category_id, g.category_name, g.category_color_hex,
  g.target_sec, g.deadline_key, g.created_at, g.completed_at, g.status
`;

/**
 * Progress is the focus time of the goal's category recorded after the goal was
 * created, and — for finished goals — not after it was completed.
 */
const PROGRESS_JOIN = `
  LEFT JOIN sessions s
    ON s.category_id = g.category_id
   AND s.phase = 'focus'
   AND s.started_at >= g.created_at
   AND (g.completed_at IS NULL OR s.started_at <= g.completed_at)
`;

function mapGoal(row: GoalRow): Goal {
  return {
    id: row.id,
    title: row.title,
    categoryId: row.category_id,
    categoryName: row.category_name,
    categoryColorHex: row.category_color_hex,
    targetSec: row.target_sec,
    deadlineKey: row.deadline_key,
    createdAt: row.created_at,
    completedAt: row.completed_at,
    status: row.status,
  };
}

export type GoalWithProgressRowMapped = Goal & { progressSec: number };

export async function listGoals(): Promise<GoalWithProgressRowMapped[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<GoalWithProgressRow>(
    `SELECT ${COLUMNS}, COALESCE(SUM(s.actual_duration_sec), 0) AS progress_sec
     FROM goals g
     ${PROGRESS_JOIN}
     GROUP BY g.id
     ORDER BY g.status ASC, g.created_at DESC`
  );

  return rows.map((row) => ({ ...mapGoal(row), progressSec: row.progress_sec }));
}

export async function getGoalById(id: string): Promise<GoalWithProgressRowMapped | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<GoalWithProgressRow>(
    `SELECT ${COLUMNS}, COALESCE(SUM(s.actual_duration_sec), 0) AS progress_sec
     FROM goals g
     ${PROGRESS_JOIN}
     WHERE g.id = ?
     GROUP BY g.id
     LIMIT 1`,
    id
  );
  return row ? { ...mapGoal(row), progressSec: row.progress_sec } : null;
}

export async function insertGoal(goal: Goal): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO goals (
      id, title, category_id, category_name, category_color_hex,
      target_sec, deadline_key, created_at, completed_at, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    goal.id,
    goal.title,
    goal.categoryId,
    goal.categoryName,
    goal.categoryColorHex,
    goal.targetSec,
    goal.deadlineKey,
    goal.createdAt,
    goal.completedAt,
    goal.status
  );
}

export async function updateGoal(goal: Goal): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE goals SET
      title = ?, category_id = ?, category_name = ?, category_color_hex = ?,
      target_sec = ?, deadline_key = ?, completed_at = ?, status = ?
     WHERE id = ?`,
    goal.title,
    goal.categoryId,
    goal.categoryName,
    goal.categoryColorHex,
    goal.targetSec,
    goal.deadlineKey,
    goal.completedAt,
    goal.status,
    goal.id
  );
}

export async function completeGoal(id: string, now: number = Date.now()): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE goals SET status = 'completed', completed_at = ? WHERE id = ?`,
    now,
    id
  );
}

export async function reopenGoal(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE goals SET status = 'active', completed_at = NULL WHERE id = ?`,
    id
  );
}

export async function deleteGoal(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM goals WHERE id = ?', id);
}

export async function countActiveGoals(): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) AS count FROM goals WHERE status = 'active'`
  );
  return row?.count ?? 0;
}
