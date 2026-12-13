import { createContext, useCallback, useContext, useMemo, type PropsWithChildren } from 'react';

import { listCategories } from '@/db/repositories/categories';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import type { Category } from '@/models/category';

const EMPTY: Category[] = [];

type CategoriesContextValue = {
  categories: Category[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  getCategory: (id: string | null | undefined) => Category | null;
};

const CategoriesContext = createContext<CategoriesContextValue | null>(null);

export function CategoriesProvider({ children }: PropsWithChildren) {
  const { data, loading, error, reload } = useAsyncResource(listCategories, EMPTY);

  const getCategory = useCallback(
    (id: string | null | undefined) => (id ? (data.find((item) => item.id === id) ?? null) : null),
    [data]
  );

  const value = useMemo<CategoriesContextValue>(
    () => ({ categories: data, loading, error, refresh: reload, getCategory }),
    [data, loading, error, reload, getCategory]
  );

  return <CategoriesContext.Provider value={value}>{children}</CategoriesContext.Provider>;
}

export function useCategories(): CategoriesContextValue {
  const context = useContext(CategoriesContext);
  if (!context) {
    throw new Error('useCategories must be used inside <CategoriesProvider>');
  }
  return context;
}
