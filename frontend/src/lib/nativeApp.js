// Native shell setup for the status bar (Android/iOS via Capacitor).
//
// targetSdk 36 forces EDGE-TO-EDGE on Android: the status bar is drawn OVER the
// webview and setOverlaysWebView / setBackgroundColor are no-ops. So the only
// knob worth setting here is the status-bar icon STYLE, and the content is kept
// clear of the bar in CSS via env(safe-area-inset-top) (see index.css / the app
// shell), which Capacitor feeds real inset values under edge-to-edge.
//
// UI v3 is a light, colourful surface by default, so the status-bar icons must
// be DARK to stay legible. Capacitor's Style.Light = light icons (for dark
// backgrounds) and Style.Dark = dark icons (for light backgrounds) — the naming
// is the reverse of what you'd guess.

import { isCapacitorNative } from '../utils/platform';

let done = false;

// Safe to call on every app start; no-ops on the web and after the first run.
export async function initNativeStatusBar() {
  if (done || !isCapacitorNative()) return;
  done = true;
  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    // Dark icons for the light UI v3 surface.
    await StatusBar.setStyle({ style: Style.Dark });
  } catch {
    /* plugin missing or unsupported platform — leave the OS default */
  }
}
