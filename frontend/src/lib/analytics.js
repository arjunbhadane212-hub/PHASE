// Thin, crash-proof wrapper around the PostHog snippet booted in
// public/index.html (window.posthog). PostHog powers both product analytics and
// the A/B tests (see src/data/experiments.js + src/hooks/useExperiment.js).
//
// Everything here is a no-op if PostHog hasn't loaded — offline, blocked by a
// content blocker, or the snippet removed — so analytics can NEVER break the
// app or throw into a render path. The snippet also runs inside the Capacitor
// Android shell (it loads array.js over the network like any other asset), so
// the same events flow from web and the installed app; we tag which with a
// `platform` super-property set in AuthContext.

function ph() {
  if (typeof window === 'undefined') return null;
  return window.posthog || null;
}

// Capture a product/conversion event. Keep names snake_case and stable — they
// are referenced by the experiment goals in docs/AB_TESTING.md.
export function track(event, props) {
  try { ph()?.capture?.(event, props || {}); } catch { /* never throw from analytics */ }
}

// Tie events to a stable user id so a person's variant stays consistent across
// devices and sessions, and conversions attribute to the right account.
export function identifyUser(id, props) {
  if (!id) return;
  try { ph()?.identify?.(String(id), props || {}); } catch { /* ignore */ }
}

// Super-properties ride along on every subsequent event (e.g. platform, mode).
export function registerProps(props) {
  try { ph()?.register?.(props || {}); } catch { /* ignore */ }
}

// Clear identity on logout so the next account on a shared device is separate.
export function resetAnalytics() {
  try { ph()?.reset?.(); } catch { /* ignore */ }
}

// Resolve a feature flag. Multivariate flags return their variant key (string);
// boolean flags return true/false; undefined until flags load or if PostHog is
// unavailable. Reading a flag also sends the standard `$feature_flag_called`
// exposure event, which is how PostHog attributes experiment conversions.
export function getFlag(key) {
  try {
    const p = ph();
    if (!p || typeof p.getFeatureFlag !== 'function') return undefined;
    return p.getFeatureFlag(key);
  } catch { return undefined; }
}

export function isFeatureOn(key) {
  try { return ph()?.isFeatureEnabled?.(key) === true; } catch { return false; }
}

// Subscribe to "flags are ready / have changed". Fires once PostHog has fetched
// this user's flag assignments, which is when a variant becomes available.
// Returns an unsubscribe function (always safe to call).
export function onFlagsReady(cb) {
  try {
    const p = ph();
    if (!p || typeof p.onFeatureFlags !== 'function') return () => {};
    const off = p.onFeatureFlags(() => { try { cb(); } catch { /* ignore */ } });
    return typeof off === 'function' ? off : (() => {});
  } catch { return () => {}; }
}

// Distinct id for this browser/device — handy on the dev experiments page.
export function getDistinctId() {
  try { return ph()?.get_distinct_id?.() || null; } catch { return null; }
}
