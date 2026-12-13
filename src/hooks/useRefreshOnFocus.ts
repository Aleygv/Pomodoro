import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';

/**
 * Runs `reload` every time the screen regains focus, but not on the very first
 * focus (the resource already loads on mount). Keeps tab screens fresh after a
 * session is recorded on another tab.
 */
export function useRefreshOnFocus(reload: () => void | Promise<void>): void {
  const firstFocus = useRef(true);

  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      void reload();
    }, [reload])
  );
}
