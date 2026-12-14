import { useCallback, useEffect, useMemo, useState } from 'react';

import { listGoals } from '@/db/repositories/goals';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { withProgress, type GoalWithProgress } from '@/models/goal';

const EMPTY: Awaited<ReturnType<typeof listGoals>> = [];
const REFRESH_MS = 60_000;

export type GoalsState = {
  active: GoalWithProgress[];
  completed: GoalWithProgress[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
};

export function useGoals(): GoalsState {
  const { data, loading, error, reload } = useAsyncResource(listGoals, EMPTY);
  useRefreshOnFocus(reload);

  // Progress and pace depend on "now", so keep a coarse clock in state instead
  // of reading the time during render.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  const refreshNow = useCallback(() => setNow(Date.now()), []);
  useRefreshOnFocus(refreshNow);

  const { active, completed } = useMemo(() => {
    const mapped = data.map((goal) => withProgress(goal, goal.progressSec, now));
    return {
      active: mapped.filter((goal) => goal.status === 'active'),
      completed: mapped
        .filter((goal) => goal.status === 'completed')
        .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0)),
    };
  }, [data, now]);

  return { active, completed, loading, error, reload };
}
