import { countCategories, insertCategory } from '@/db/repositories/categories';
import { inputToCategory } from '@/models/category';

/**
 * The app is usable right after the first launch: seed one category that
 * matches the classic Pomodoro preset.
 */
export async function ensureSeedData(): Promise<void> {
  const existing = await countCategories();
  if (existing > 0) {
    return;
  }

  const category = inputToCategory(
    {
      name: 'Программирование',
      colorHex: '#FF6B4A',
      workDurationMin: 50,
      shortBreakMin: 10,
      longBreakMin: 20,
      cyclesCount: 4,
      backgroundImagePath: null,
      overlayOpacity: 0.65,
      backgroundLuminance: null,
    },
    { sortOrder: 0 }
  );

  await insertCategory(category);
}
