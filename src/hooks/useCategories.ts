import { listCategories } from '@/db/repositories/categories';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import type { Category } from '@/models/category';

const EMPTY: Category[] = [];

export type CategoriesState = {
  categories: Category[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
};

export function useCategories(): CategoriesState {
  const { data, loading, error, reload } = useAsyncResource(listCategories, EMPTY);
  return { categories: data, loading, error, refresh: reload };
}
