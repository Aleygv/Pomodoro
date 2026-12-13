import { useCallback, useMemo } from 'react';

import { getSessionsForDateKey, type CategoryTotal } from '@/db/repositories/sessions';
import { useAsyncResource } from '@/hooks/useAsyncResource';

const EMPTY: Awaited<ReturnType<typeof getSessionsForDateKey>> = [];

export type DayDetail = {
  sessions: Awaited<ReturnType<typeof getSessionsForDateKey>>;
  totals: CategoryTotal[];
  totalSec: number;
  firstSessionAt: number | null;
  lastSessionAt: number | null;
  loading: boolean;
};

/** Chronological sessions plus per-category totals for a single day. */
export function useDayDetail(dateKey: string | null): DayDetail {
  const loader = useCallback(
    () => (dateKey ? getSessionsForDateKey(dateKey) : Promise.resolve(EMPTY)),
    [dateKey]
  );

  const { data, loading } = useAsyncResource(loader, EMPTY);

  return useMemo(() => {
    const focusSessions = data.filter((session) => session.phase === 'focus');
    const totalsByCategory = new Map<string, CategoryTotal>();

    for (const session of focusSessions) {
      const existing = totalsByCategory.get(session.categoryId);
      if (existing) {
        existing.totalSec += session.actualDurationSec;
        existing.sessionCount += 1;
      } else {
        totalsByCategory.set(session.categoryId, {
          categoryId: session.categoryId,
          categoryName: session.categoryName,
          colorHex: session.categoryColorHex,
          totalSec: session.actualDurationSec,
          sessionCount: 1,
        });
      }
    }

    const totals = [...totalsByCategory.values()].sort((a, b) => b.totalSec - a.totalSec);
    const totalSec = totals.reduce((sum, item) => sum + item.totalSec, 0);

    return {
      sessions: data,
      totals,
      totalSec,
      firstSessionAt: data.length > 0 ? data[0].startedAt : null,
      lastSessionAt: data.length > 0 ? data[data.length - 1].endedAt : null,
      loading,
    };
  }, [data, loading]);
}
