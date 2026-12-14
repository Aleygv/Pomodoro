import { useCallback, useMemo } from 'react';

import { getDayCategoryTotals, type CategoryTotal } from '@/db/repositories/sessions';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';

const EMPTY: Awaited<ReturnType<typeof getDayCategoryTotals>> = [];

export type RangeActivity = {
  /** Category totals per day, sorted by minutes descending. */
  byDate: Map<string, CategoryTotal[]>;
  /** Total focus seconds per day. */
  totalByDate: Map<string, number>;
  /** Dominant (longest) category color per day. */
  colorByDate: Map<string, string>;
  totalSec: number;
  sessionCount: number;
  /** Biggest single-day total, useful for scaling charts. */
  maxDaySec: number;
  loading: boolean;
  reload: () => Promise<void>;
};

/**
 * One query for any inclusive date range (week, month, year). Grouping and
 * aggregation happen in memory, so switching views costs nothing extra.
 */
export function useRangeActivity(startKey: string, endKey: string): RangeActivity {
  const loader = useCallback(
    () => getDayCategoryTotals(startKey, endKey),
    [startKey, endKey]
  );

  const { data, loading, reload } = useAsyncResource(loader, EMPTY);
  useRefreshOnFocus(reload);

  return useMemo(() => {
    const byDate = new Map<string, CategoryTotal[]>();
    const totalByDate = new Map<string, number>();
    const colorByDate = new Map<string, string>();
    let totalSec = 0;
    let sessionCount = 0;
    let maxDaySec = 0;

    for (const row of data) {
      const total: CategoryTotal = {
        categoryId: row.categoryId,
        categoryName: row.categoryName,
        colorHex: row.colorHex,
        totalSec: row.totalSec,
        sessionCount: row.sessionCount,
      };

      const list = byDate.get(row.dateKey);
      if (list) {
        list.push(total);
      } else {
        byDate.set(row.dateKey, [total]);
      }

      totalByDate.set(row.dateKey, (totalByDate.get(row.dateKey) ?? 0) + row.totalSec);
      totalSec += row.totalSec;
      sessionCount += row.sessionCount;
    }

    for (const [dateKey, list] of byDate) {
      // Rows arrive ordered by minutes descending within a day.
      if (list[0]) {
        colorByDate.set(dateKey, list[0].colorHex);
      }
      const dayTotal = totalByDate.get(dateKey) ?? 0;
      if (dayTotal > maxDaySec) {
        maxDaySec = dayTotal;
      }
    }

    return {
      byDate,
      totalByDate,
      colorByDate,
      totalSec,
      sessionCount,
      maxDaySec,
      loading,
      reload,
    };
  }, [data, loading, reload]);
}
