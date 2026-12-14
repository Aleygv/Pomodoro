import { getDatabase } from '@/db/database';
import type { Category } from '@/models/category';

type CategoryRow = {
  id: string;
  name: string;
  color_hex: string;
  work_duration_sec: number;
  short_break_sec: number;
  long_break_sec: number | null;
  cycles_count: number;
  background_image_path: string | null;
  overlay_opacity: number;
  background_luminance: number | null;
  created_at: number;
  updated_at: number;
  sort_order: number;
};

const COLUMNS = `
  id, name, color_hex, work_duration_sec, short_break_sec, long_break_sec,
  cycles_count, background_image_path, overlay_opacity, background_luminance,
  created_at, updated_at, sort_order
`;

function mapCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    colorHex: row.color_hex,
    workDurationSec: row.work_duration_sec,
    shortBreakSec: row.short_break_sec,
    longBreakSec: row.long_break_sec,
    cyclesCount: row.cycles_count,
    backgroundImagePath: row.background_image_path,
    overlayOpacity: row.overlay_opacity,
    backgroundLuminance: row.background_luminance,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    sortOrder: row.sort_order,
  };
}

export async function listCategories(): Promise<Category[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<CategoryRow>(
    `SELECT ${COLUMNS} FROM categories ORDER BY sort_order ASC, created_at ASC`
  );
  return rows.map(mapCategory);
}

export async function getCategoryById(id: string): Promise<Category | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<CategoryRow>(
    `SELECT ${COLUMNS} FROM categories WHERE id = ? LIMIT 1`,
    id
  );
  return row ? mapCategory(row) : null;
}

export async function insertCategory(category: Category): Promise<void> {
  const db = await getDatabase();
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

export async function updateCategory(category: Category): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE categories SET
      name = ?, color_hex = ?, work_duration_sec = ?, short_break_sec = ?,
      long_break_sec = ?, cycles_count = ?, background_image_path = ?,
      overlay_opacity = ?, background_luminance = ?, updated_at = ?, sort_order = ?
    WHERE id = ?`,
    category.name,
    category.colorHex,
    category.workDurationSec,
    category.shortBreakSec,
    category.longBreakSec,
    category.cyclesCount,
    category.backgroundImagePath,
    category.overlayOpacity,
    category.backgroundLuminance,
    category.updatedAt,
    category.sortOrder,
    category.id
  );
}

/** Sessions are removed by the `ON DELETE CASCADE` foreign key. */
export async function deleteCategory(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM categories WHERE id = ?', id);
}

export async function countCategories(): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) AS count FROM categories');
  return row?.count ?? 0;
}

export async function getNextSortOrder(): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ max_order: number | null }>(
    'SELECT MAX(sort_order) AS max_order FROM categories'
  );
  return (row?.max_order ?? -1) + 1;
}

/** Stores a measured brightness without touching the rest of the row. */
export async function setCategoryBackgroundLuminance(
  id: string,
  luminance: number | null
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE categories SET background_luminance = ? WHERE id = ?',
    luminance === null ? null : Math.min(1, Math.max(0, luminance)),
    id
  );
}
