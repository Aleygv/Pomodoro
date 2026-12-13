import { countSessions } from '@/db/repositories/sessions';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';

/** Total number of stored sessions, used by the settings summary. */
export function useSessionCount(): { count: number; loading: boolean; refresh: () => void } {
  const { data, loading, reload } = useAsyncResource(countSessions, 0);

  useRefreshOnFocus(reload);

  return { count: data, loading, refresh: () => void reload() };
}
