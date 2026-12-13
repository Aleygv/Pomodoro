import { useCallback, useMemo } from 'react';

import { getDayCategoryTotals, type CategoryTotal } from '@/db/repositories/sessions';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { monthDateKeyRange } from '@/lib/date';

const EMPTY: Awaited<ReturnType<typeof getDayCategoryTotals>> = [];

export type MonthActivity = {
  byDate: Map<string, CategoryTotal[]>;
  totalSec: number;
  sessionCount: number;
  loading: boolean;
  reload: () => Promise<void>;
};

/**
 * Focus totals for the whole visible month, grouped per day. The calendar then
 * only needs one query per month instead of one per cell.
 */
export function useMonthActivity(month: Date): MonthActivity {
  const { startKey, endKey } = useMemo(() => monthDateKeyRange(month), [month]);

  const loader = useCallback(
    () => getDayCategoryTotals(startKey, endKey),
    [startKey, endKey]
  );

  const { data, loading, reload } = useAsyncResource(loader, EMPTY);
  useRefreshOnFocus(reload);

  const { byDate, totalSec, sessionCount } = useMemo(() => {
    const map = new Map<string, CategoryTotal[]>();
    let seconds = 0;
    let sessions = 0;

    for (const row of data) {
      const list = map.get(row.dateKey);
      const total: CategoryTotal = {
        categoryId: row.categoryId,
        categoryName: row.categoryName,
        colorHex: row.colorHex,
        totalSec: row.totalSec,
        sessionCount: row.sessionCount,
      };
      if (list) {
        list.push(total);
      } else {
        map.set(row.dateKey, [total]);
      }
      seconds += row.totalSec;
      sessions += row.sessionCount;
    }

    return { byDate: map, totalSec: seconds, sessionCount: sessions };
  }, [data]);

  return { byDate, totalSec, sessionCount, loading, reload };
}
