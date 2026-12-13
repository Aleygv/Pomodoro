import { useCallback, useEffect, useState } from 'react';

export type AsyncResource<T> = {
  data: T;
  loading: boolean;
  error: string | null;
  /** Re-reads the source and keeps the previous value until the new one lands. */
  reload: () => Promise<void>;
  /** Local, optimistic update (for example after an edit). */
  setData: (value: T) => void;
};

/**
 * Reads an async source (SQLite repositories in this app) on mount and on
 * demand. Cancels late results after unmount so that no state is written to a
 * dead component.
 */
export function useAsyncResource<T>(loader: () => Promise<T>, initialValue: T): AsyncResource<T> {
  const [data, setData] = useState<T>(initialValue);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const next = await loader();
      setData(next);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Не удалось загрузить данные');
    } finally {
      setLoading(false);
    }
  }, [loader]);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const next = await loader();
        if (cancelled) return;
        setData(next);
        setError(null);
      } catch (cause) {
        if (cancelled) return;
        setError(cause instanceof Error ? cause.message : 'Не удалось загрузить данные');
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [loader]);

  return { data, loading, error, reload, setData };
}
