// Native (Capacitor Android/iOS) Google OAuth.
//
// Google refuses OAuth inside a plain WebView ("disallowed_useragent"), so the
// in-app web flow (window redirect) can't be used in the installed app. Instead:
//   1. We ask Supabase for the provider URL (skipBrowserRedirect) and open it in
//      a system Custom Tab (@capacitor/browser).
//   2. Google → Supabase callback → redirects to our custom-scheme deep link
//      (app.phasehabits.phase://auth-callback), which Android routes back into
//      the app (intent-filter in AndroidManifest.xml).
//   3. initNativeAuthDeepLink() catches that URL, pulls the tokens out and hands
//      them to Supabase, closes the Custom Tab, and lands on the dashboard.
//
// The custom-scheme URL must also be on Supabase's Auth → URL Configuration
// Redirect URLs allow-list, or the callback is rejected.

import { supabase } from './supabaseClient';
import { isCapacitorNative } from '../utils/platform';

export const NATIVE_OAUTH_REDIRECT = 'app.phasehabits.phase://auth-callback';

// Kick off Google sign-in in the native shell. Throws on failure so the caller
// (AuthContext.signInWithGoogle) can surface a toast.
export async function signInWithGoogleNative() {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: NATIVE_OAUTH_REDIRECT,
      skipBrowserRedirect: true,
      queryParams: { access_type: 'offline', prompt: 'select_account' },
    },
  });
  if (error) throw error;
  if (!data?.url) throw new Error('Could not start Google sign-in.');
  const { Browser } = await import('@capacitor/browser');
  await Browser.open({ url: data.url });
  return { native: true };
}

let deepLinkBound = false;

// Register the OAuth-return listener exactly once (native only). Safe to call on
// every app start; it no-ops on the web and after the first bind.
export async function initNativeAuthDeepLink() {
  if (deepLinkBound || !isCapacitorNative()) return;
  deepLinkBound = true;
  const { App } = await import('@capacitor/app');
  App.addListener('appUrlOpen', async ({ url }) => {
    if (!url || url.indexOf('auth-callback') === -1) return;
    try {
      // Implicit flow puts the tokens in the URL fragment; PKCE uses ?code=.
      const frag = url.split('#')[1] || '';
      const queryPart = (url.split('?')[1] || '').split('#')[0];
      const params = new URLSearchParams(frag || queryPart);
      const access_token = params.get('access_token');
      const refresh_token = params.get('refresh_token');
      const code = params.get('code');
      const err = params.get('error_description') || params.get('error');

      if (access_token && refresh_token) {
        await supabase.auth.setSession({ access_token, refresh_token });
      } else if (code) {
        await supabase.auth.exchangeCodeForSession(code);
      } else if (err) {
        throw new Error(decodeURIComponent(err));
      } else {
        return; // not an auth URL we understand — leave it alone
      }

      // Mirror the web flow: land on the app (ProtectedRoute sends brand-new
      // Google users on to onboarding). The session is already persisted, so
      // this reload comes back signed in.
      if (typeof window !== 'undefined') window.location.replace('/dashboard');
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error('Google sign-in could not be completed', e);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('phase:oauth-error', { detail: e?.message || 'Google sign-in failed' }));
      }
    } finally {
      try {
        const { Browser } = await import('@capacitor/browser');
        await Browser.close();
      } catch { /* tab already gone */ }
    }
  });
}
