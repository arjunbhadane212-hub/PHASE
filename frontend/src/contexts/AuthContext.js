import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabaseClient';
import { registerServiceWorker, syncPushSubscription, disablePush } from '../lib/push';
import { isCapacitorNative, isStandaloneDisplay } from '../utils/platform';
import { identifyUser, resetAnalytics, registerProps, track } from '../lib/analytics';

// The device's local calendar day (YYYY-MM-DD).
function localDateStr(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Once per session: tell the server our timezone (drives streak day boundaries
// and when reminders fire) and refresh this device's push subscription.
let deviceSynced = false;
async function syncDevice(profile) {
  if (deviceSynced) return;
  deviceSynced = true;
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && profile?.timezone !== tz) await supabase.rpc('set_my_timezone', { p_tz: tz });
  } catch { /* non-fatal */ }
  registerServiceWorker().then(() => syncPushSubscription()).catch(() => {});
}

const AuthContext = createContext(null);

// How often to re-check an already-open session for a ban. Auth-level bans
// (auth.users.banned_until, set by the admin dashboard) block new logins and
// token refreshes immediately, but a tab that is already signed in keeps its
// current access token until it expires — this poll is what kicks that tab
// out promptly instead of waiting up to an hour.
const BAN_POLL_MS = 60_000;

// NOTE: FastAPI-shaped error helper, still used by the password-reset and
// settings flows that have not yet been migrated off the old backend.
// Supabase auth errors (login/signup) are surfaced directly via e.message.
export function formatApiErrorDetail(detail) {
  if (detail == null) return "Something went wrong. Please try again.";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail))
    return detail.map((e) => (e && typeof e.msg === "string" ? e.msg : JSON.stringify(e))).filter(Boolean).join(" ");
  if (detail && typeof detail.msg === "string") return detail.msg;
  return String(detail);
}

// Fetch the user's profile row, retrying briefly. Right after signup (and the
// first OAuth login) the row is created by the handle_new_user DB trigger,
// which can land a beat after the auth session does — a single-shot read then
// 404s and the caller treats the account as profile-less. A profile-less user
// has no `onboarding_completed`, which reads as falsy and wrongly bounces an
// established account back into onboarding, so it is worth a couple of retries.
async function fetchProfile(userId, { retries = 3 } = {}) {
  let lastError;
  for (let attempt = 0; attempt < retries; attempt++) {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();
    if (!error && data) return data;
    lastError = error;
    // Short, growing backoff to ride out trigger lag / a transient blip.
    await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
  }
  throw lastError ?? new Error('Profile not found');
}

function mergeAuthUser(authUser, profile) {
  if (!authUser) return false;
  return {
    id: authUser.id,
    email: authUser.email,
    ...profile,
  };
}

// ── Referral / invite links ────────────────────────────────────────────────
// An invite link carries ?ref=<username>. We stash it the moment the app opens
// (before any sign-in), then once this device is authenticated accept_referral
// auto-friends the inviter. Works for brand-new signups and for an existing
// user who taps a friend's link.
const REF_KEY = 'phase_ref';
function captureReferral() {
  try {
    const ref = new URLSearchParams(window.location.search).get('ref');
    if (ref && /^[a-z0-9_]{2,30}$/i.test(ref)) {
      localStorage.setItem(REF_KEY, ref);
      const u = new URL(window.location.href);
      u.searchParams.delete('ref');
      window.history.replaceState({}, '', u.toString());
    }
  } catch { /* no URL / storage — ignore */ }
}
let referralTried = false;
async function maybeAcceptReferral(myUsername) {
  if (referralTried) return;
  let ref = null;
  try { ref = localStorage.getItem(REF_KEY); } catch { /* ignore */ }
  if (!ref) return;
  if (myUsername && ref.toLowerCase() === String(myUsername).toLowerCase()) {
    try { localStorage.removeItem(REF_KEY); } catch { /* ignore */ }
    return;
  }
  referralTried = true;
  try {
    const { data } = await supabase.rpc('accept_referral', { p_ref_username: ref });
    if (data) { try { localStorage.removeItem(REF_KEY); } catch { /* ignore */ } }
  } catch {
    referralTried = false; // transient — let a later load retry this session
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // null = checking, false = not auth, object = auth
  const [loading, setLoading] = useState(true);
  const hasChecked = useRef(false);
  // Mirror of `user` so loadUser can read the previous value without being
  // re-created on every change (keeps the onAuthStateChange subscription stable).
  const userRef = useRef(null);
  useEffect(() => { userRef.current = user; }, [user]);

  const loadUser = useCallback(async (authUser) => {
    if (!authUser) {
      setUser(false);
      return false;
    }
    // Check-on-load streak settlement: there is no daily cron, so day-boundary
    // logic runs here. evaluate_streak() breaks a lapsed streak, or consumes
    // Streak Shields to bridge missed days. Idempotent + cheap; safe to await
    // before reading the profile so the fetched row reflects the result.
    try {
      await supabase.rpc('evaluate_streak', { p_client_date: localDateStr() });
    } catch { /* non-fatal — never block sign-in on this */ }
    let merged;
    try {
      const profile = await fetchProfile(authUser.id);
      // Admin-panel ban check: banned_at is set by admin_ban_user alongside
      // auth.users.banned_until. The auth-level ban already blocks new
      // logins/refreshes; this is what kicks an already-open tab out instead
      // of leaving it running with a stale session.
      if (profile?.banned_at) {
        await supabase.auth.signOut();
        setUser('banned');
        return 'banned';
      }

      merged = mergeAuthUser(authUser, profile);
      syncDevice(profile);
    } catch {
      // Profile fetch failed even after retries (network blip, or an
      // onAuthStateChange token-refresh re-run while offline). Do NOT fabricate
      // a profile-less user — that drops `onboarding_completed` and bounces an
      // established session into onboarding. Keep the last known profile for
      // this same account if we have one; only fall back to a bare user when we
      // genuinely have nothing for this id.
      const prev = userRef.current;
      if (prev && typeof prev === 'object' && prev.id === authUser.id) {
        merged = prev;
      } else {
        merged = mergeAuthUser(authUser, null);
      }
    }
    // Tie analytics + A/B assignments to the account so a person's variant is
    // stable across sessions/devices and conversions attribute correctly.
    if (merged && typeof merged === 'object' && merged.id) {
      identifyUser(merged.id, {
        onboarded: !!merged.onboarding_completed,
        is_pro: !!merged.is_pro,
      });
    }
    setUser(merged);
    // Honour a pending invite link now that we know who this is.
    if (merged && merged.username) maybeAcceptReferral(merged.username);
    return merged;
  }, []);

  const checkAuth = useCallback(async () => {
    if (hasChecked.current) return;
    hasChecked.current = true;

    const { data: { session } } = await supabase.auth.getSession();
    await loadUser(session?.user ?? null);
    setLoading(false);
  }, [loadUser]);

  useEffect(() => {
    // Tag every event with where it came from so web vs. installed Android app
    // can be compared (and A/B results split by platform) in PostHog.
    registerProps({
      platform: isCapacitorNative() ? 'android_app' : (isStandaloneDisplay() ? 'installed_pwa' : 'web'),
    });
  }, []);

  useEffect(() => {
    captureReferral();
    checkAuth();
    // Native only: catch the Google OAuth deep link and complete the session,
    // and set the status-bar icon style for the light UI v3 surface.
    if (isCapacitorNative()) {
      import('../lib/nativeAuth').then((m) => m.initNativeAuthDeepLink()).catch(() => {});
      import('../lib/nativeApp').then((m) => m.initNativeStatusBar()).catch(() => {});
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      loadUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, [checkAuth, loadUser]);

  // Poll a signed-in session for a fresh ban (see BAN_POLL_MS comment above).
  useEffect(() => {
    if (!user || user === false || user === 'banned') return;
    const interval = setInterval(() => {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user) loadUser(session.user);
      });
    }, BAN_POLL_MS);
    return () => clearInterval(interval);
  }, [user, loadUser]);

  const login = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    track('login_completed', { method: 'password' });
    return loadUser(data.user);
  };

  const register = async (firstName, lastName, email, password) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { first_name: firstName, last_name: lastName },
      },
    });
    if (error) throw error;
    track('signup_completed', { method: 'password' });
    if (data.user) return loadUser(data.user);
    return false;
  };

  // OAuth sign-in. The browser is redirected to the provider, then back to
  // `/auth/callback`, which lets our existing onAuthStateChange pick up the
  // session and route via LandingOrRedirect. New users land with a profile
  // created by the handle_new_user trigger (name pulled from the OAuth
  // payload) and no onboarding, so they're sent to /onboarding.
  const signInWithGoogle = async () => {
    // Pre-flight: if Google isn't switched on for this project, Supabase would
    // bounce the user to a raw JSON error page. Say so here instead.
    try {
      const res = await fetch(`${process.env.REACT_APP_SUPABASE_URL}/auth/v1/settings`, {
        headers: { apikey: process.env.REACT_APP_SUPABASE_ANON_KEY },
      });
      const settings = await res.json();
      if (settings?.external && settings.external.google === false) {
        throw new Error('Google sign-in is being set up. Use email for now — you can link Google later with the same email.');
      }
    } catch (e) {
      if (e?.message?.startsWith('Google sign-in')) throw e;
      /* network hiccup on the pre-check: let the real redirect try */
    }

    // Native shell (Capacitor): Google blocks OAuth inside a WebView, so the
    // in-app flow opens a system Custom Tab and returns via a deep link. See
    // lib/nativeAuth.js (listener registered on mount below).
    if (isCapacitorNative()) {
      const { signInWithGoogleNative } = await import('../lib/nativeAuth');
      return signInWithGoogleNative();
    }

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        // Land on /dashboard. The ProtectedRoute at that path will bounce new
        // users to /onboarding (onboarding_completed=false) or let them through.
        redirectTo: `${window.location.origin}/dashboard`,
        queryParams: { access_type: 'offline', prompt: 'select_account' },
      },
    });
    if (error) throw error;
    return data;
  };

  const logout = async () => {
    // A shared phone must stop getting the previous account's reminders.
    await disablePush().catch(() => {});
    deviceSynced = false;
    await supabase.auth.signOut();
    resetAnalytics();
    setUser(false);
  };

  const updateUser = (updates) => {
    setUser(prev => prev ? { ...prev, ...updates } : prev);
  };

  const refreshUser = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) {
      setUser(false);
      return null;
    }
    const profile = await fetchProfile(session.user.id).catch(() => null);
    const merged = mergeAuthUser(session.user, profile);
    setUser(merged);
    return merged;
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      login,
      register,
      signInWithGoogle,
      logout,
      updateUser,
      refreshUser,
      isAuthenticated: !!user && user !== false && user !== 'banned',
      isBanned: user === 'banned'
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
