// Android hardware / gesture "back" handling for the installed app.
//
// Android fires a system back press that, if left unhandled, closes the whole
// app — even when the user only meant to back out of a screen or an open panel.
// iPhone has no system back button at all (it uses an in-app back button plus
// an edge-swipe), so this is purely an Android concern; it no-ops everywhere
// else via isCapacitorNative().
//
// Two pieces:
//   • useBackHandler(fn, active) — any open overlay (side panel, modal, sheet)
//     registers a dismisser. Handlers run last-registered-first (LIFO), and the
//     first to return true "consumes" the press, so back closes the topmost
//     overlay before it ever touches navigation.
//   • useAndroidBackButton(onNavigateBack) — mounted ONCE at the app shell. It
//     owns the single Capacitor listener and runs the full chain: overlays →
//     in-app navigation → send the app to the background (never a hard exit).

import { useEffect, useRef } from 'react';
import { isCapacitorNative } from '../utils/platform';

// LIFO stack of overlay dismissers. Module-level so every useBackHandler shares
// one stack regardless of where it's mounted in the tree.
const overlayHandlers = [];

function runOverlayHandlers() {
  for (let i = overlayHandlers.length - 1; i >= 0; i--) {
    try {
      if (overlayHandlers[i]() === true) return true;
    } catch {
      /* a broken dismisser must not swallow the back press */
    }
  }
  return false;
}

// Register a back-press dismisser for an overlay. `active` lets a component keep
// the hook mounted (stable hook order) while only participating when open.
export function useBackHandler(handler, active = true) {
  const ref = useRef(handler);
  ref.current = handler;

  useEffect(() => {
    if (!active) return undefined;
    const fn = () => ref.current();
    overlayHandlers.push(fn);
    return () => {
      const i = overlayHandlers.lastIndexOf(fn);
      if (i !== -1) overlayHandlers.splice(i, 1);
    };
  }, [active]);
}

// Mount once at the app shell. `onNavigateBack` should move back within the app
// and return true, or return false when already at a root screen (so we can
// background the app instead of navigating nowhere).
export function useAndroidBackButton(onNavigateBack) {
  const navRef = useRef(onNavigateBack);
  navRef.current = onNavigateBack;

  useEffect(() => {
    if (!isCapacitorNative()) return undefined;

    let cancelled = false;
    let remove = () => {};

    (async () => {
      const { App } = await import('@capacitor/app');
      const sub = await App.addListener('backButton', () => {
        // 1) Topmost open overlay gets first refusal.
        if (runOverlayHandlers()) return;
        // 2) Walk back within the SPA if there's anywhere to go.
        if (navRef.current?.() === true) return;
        // 3) At a root screen: drop to the background like the Home gesture.
        //    Never exitApp() under the user — minimizing is reversible.
        App.minimizeApp();
      });
      if (cancelled) sub.remove();
      else remove = () => sub.remove();
    })();

    return () => {
      cancelled = true;
      remove();
    };
  }, []);
}
