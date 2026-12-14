import { createContext, useCallback, useContext, useEffect, useMemo, useRef, type PropsWithChildren } from 'react';

import {
  listCategories,
  setCategoryBackgroundLuminance,
} from '@/db/repositories/categories';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { measureImageLuminance } from '@/lib/imageBrightness';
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

  /**
   * Categories created before brightness measurement existed (or restored from
   * an older backup) have a photo but no luminance. Measure them once in the
   * background and persist the result, so the text tone corrects itself
   * without the user re-picking the image.
   */
  const backfilledRef = useRef(new Set<string>());
  useEffect(() => {
    const pending = data.filter(
      (category) =>
        category.backgroundImagePath &&
        category.backgroundLuminance === null &&
        !backfilledRef.current.has(category.id)
    );
    if (pending.length === 0) {
      return;
    }

    let cancelled = false;

    void (async () => {
      let changed = false;
      for (const category of pending) {
        backfilledRef.current.add(category.id);
        if (!category.backgroundImagePath) {
          continue;
        }
        const luminance = await measureImageLuminance(category.backgroundImagePath);
        if (luminance === null || cancelled) {
          continue;
        }
        await setCategoryBackgroundLuminance(category.id, luminance);
        changed = true;
      }
      if (changed && !cancelled) {
        await reload();
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [data, reload]);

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
