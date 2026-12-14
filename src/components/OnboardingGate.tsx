import { useRouter, useSegments } from 'expo-router';
import { useEffect } from 'react';

import { useSettings } from '@/store/settings';

/**
 * Sends first-time users to the onboarding screen.
 *
 * Runs after settings load so it never flashes the tabs for someone who has
 * already finished it. Once the user completes onboarding, the flag flips and
 * this effect does nothing on subsequent visits.
 */
export function OnboardingGate() {
  const { settings, loading } = useSettings();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) {
      return;
    }

    const onOnboarding = segments[0] === 'onboarding';

    if (!settings.onboardingCompleted && !onOnboarding) {
      router.replace('/onboarding');
    }
  }, [loading, router, segments, settings.onboardingCompleted]);

  return null;
}
