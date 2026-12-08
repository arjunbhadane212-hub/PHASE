# Testing Phase on a real Android phone

This is how to put the **native Android app** (not the website in a browser) on
your phone and try it. It's a *debug* build — free, no Play Store, no signing,
installs straight from the file.

---

## What you get

- App name on the phone: **Phase** (package `app.phasehabits.phase`).
- The Phase "P" launcher icon (lime), a matching splash, a proper status bar,
  and the Android Back button steps through the app instead of closing it.
- It points at the **production** Supabase, so sign in with your real account.
- It's a debug APK: fine for testing, **not** for uploading to Google Play
  (that needs a signed `prodRelease` build).

---

## Already built for you

A ready-to-install debug APK is at the repo root:

```
~/PHASE REPO/Phase-debug.apk
```

Jump to **Install it on your phone** below. Rebuild it only after you change the
app (next section).

---

## Build the APK

A JDK 21 is required (Android Studio's bundled JDK 25 is too new for this
project's Gradle). It's installed via Homebrew at `openjdk@21`.

```bash
cd ~/"PHASE REPO"/frontend && yarn app:build:prod
```

```bash
cd ~/"PHASE REPO"/frontend/android && JAVA_HOME="$(/opt/homebrew/bin/brew --prefix openjdk@21)/libexec/openjdk.jdk/Contents/Home" ./gradlew :app:assembleProdDebug
```

The APK lands at:

```
frontend/android/app/build/outputs/apk/prod/debug/app-prod-debug.apk
```

`yarn app:build:prod` rebuilds the web bundle and `cap sync`s it in, so run it
whenever you change the app; then re-run the gradle line.

---

## Install it on your phone

### Option A — USB cable (fastest, lets you see logs)

1. On the phone: **Settings → About phone → tap "Build number" 7 times** to
   unlock Developer options, then **Settings → System → Developer options →
   turn on "USB debugging."**
2. Plug the phone into the Mac. Tap **Allow** on the "Allow USB debugging?"
   prompt that appears on the phone.
3. Install:

```bash
"$HOME/Library/Android/sdk/platform-tools/adb" install -r "$HOME/PHASE REPO/frontend/android/app/build/outputs/apk/prod/debug/app-prod-debug.apk"
```

4. Open **Phase** from the app drawer. To watch logs while you use it:

```bash
"$HOME/Library/Android/sdk/platform-tools/adb" logcat | grep -i -E "phase|chromium|capacitor"
```

### Option B — no cable

1. Send the APK to the phone (Google Drive, email it to yourself, or a USB file
   copy). The file is `app-prod-debug.apk` at the path above.
2. On the phone, tap the file. Android asks to allow installing from this
   source — allow it, then **Install**.
3. Open **Phase**.

---

## What to check once it's open

- Splash shows the Phase logo, then the app (not a white flash or the old
  Capacitor icon).
- Status bar icons are readable (dark on the light theme).
- The hardware **Back** button moves back a screen; it only exits from the home
  screen.
- Sign in, add a habit, check it off — the normal loop. (Needs internet; the
  free Supabase project wakes from sleep on first request, so the very first
  load can take a few seconds.)

---

## Notes

- **A/B tests / PostHog** run in the app the same as on the web (PostHog loads
  over the network), and every event is tagged `platform: android_app` so you
  can split web vs. app in PostHog. The `/dev/experiments` page is web-only
  (it's stripped from production builds).
- **Push notifications**: web push via the service worker does not run inside
  the Android WebView. Native push (FCM) is a separate follow-up; it's not in
  this build.
- Building in **Android Studio** directly will fail with "Unsupported class file
  major version 69" because its bundled JDK is 25. Either use the APK above, or
  set **Settings → Build Tools → Gradle → Gradle JDK** to the `openjdk@21` you
  installed.
