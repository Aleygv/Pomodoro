import { createContext, useCallback, useContext, useMemo, type PropsWithChildren } from 'react';

import { getAppSettings, updateAppSettings } from '@/db/repositories/settings';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { DEFAULT_SETTINGS, type AppSettings } from '@/models/settings';

type SettingsContextValue = {
  settings: AppSettings;
  loading: boolean;
  update: (patch: Partial<AppSettings>) => Promise<void>;
  reload: () => Promise<void>;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: PropsWithChildren) {
  const { data, loading, setData, reload } = useAsyncResource(getAppSettings, DEFAULT_SETTINGS);

  const update = useCallback(
    async (patch: Partial<AppSettings>) => {
      // Optimistic: switches must react instantly, the write is durable anyway.
      setData({ ...data, ...patch });
      const next = await updateAppSettings(patch);
      setData(next);
    },
    [data, setData]
  );

  const value = useMemo<SettingsContextValue>(
    () => ({ settings: data, loading, update, reload }),
    [data, loading, update, reload]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used inside <SettingsProvider>');
  }
  return context;
}