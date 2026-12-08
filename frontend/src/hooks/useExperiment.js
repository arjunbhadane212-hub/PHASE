import { useEffect, useState, useCallback } from 'react';
import { getFlag, onFlagsReady } from '../lib/analytics';
import { experimentDefault } from '../data/experiments';

// Returns the active variant string for an A/B test (see data/experiments.js).
//
// It starts on `control` (the registry's first variant) so the first paint is
// always the app's existing behaviour — no flash, nothing broken if PostHog is
// slow, blocked, or the flag doesn't exist yet. Once PostHog fetches this
// user's flag assignments it swaps to the real variant and stays there.
//
// Reading the flag also emits PostHog's `$feature_flag_called` exposure event,
// which is how the Experiment attributes later conversions to a variant — so
// just calling this hook on a surface is enough to enrol the user correctly.
//
// Usage:
//   const v = useExperiment('home_empty_cta');
//   return <Cta label={{ control: 'Add a habit', momentum: 'Start the streak' }[v]} />;
export function useExperiment(key) {
  const fallback = experimentDefault(key);

  const read = useCallback(() => {
    const v = getFlag(key);
    return typeof v === 'string' && v ? v : fallback;
  }, [key, fallback]);

  const [variant, setVariant] = useState(read);

  useEffect(() => {
    // Re-read now (flags may already be cached from a previous page) and again
    // whenever PostHog signals that assignments are ready/changed.
    setVariant(read());
    const off = onFlagsReady(() => setVariant(read()));
    return off;
  }, [read]);

  return variant;
}

// Convenience for boolean experiments / kill-switches where you only need on/off.
// A PostHog boolean flag resolves to the string "true"; a 2-way multivariate
// test conventionally uses a "test" variant. Either counts as on.
export function useFeatureOn(key) {
  const v = useExperiment(key);
  return v === 'test' || v === 'true' || v === true;
}
