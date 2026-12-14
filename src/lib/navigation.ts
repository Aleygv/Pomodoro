import { router } from 'expo-router';

/**
 * `router.back()` throws `GO_BACK` when the screen was opened directly (deep
 * link, page reload on web, restored state). Fall back to the tab root instead
 * of surfacing a navigation error to the user.
 */
export function goBack(fallback: '/' | '/goals' | '/settings' = '/') {
  if (router.canGoBack()) {
    router.back();
    return;
  }
  router.replace(fallback);
}
