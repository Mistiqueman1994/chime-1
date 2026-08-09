# Reminder

A voice reminder app: pick a date and time on a calendar, give it a title, and
it speaks the reminder out loud when it's due (and again a minute later).

The app itself lives in [`www/`](www) as plain HTML/CSS/JS with no build step.
It's packaged two ways from that same source:

- [`electron/`](electron) — Windows desktop app
- [`mobile/`](mobile) — Android app (Capacitor)

## Get a build without building it yourself

Push to any branch and GitHub Actions ([`.github/workflows/build.yml`](.github/workflows/build.yml))
builds both platforms automatically. Open the workflow run and download:

- **`reminder-windows`** — contains `Reminder Setup <version>.exe` (installer) and a portable `.zip`
- **`reminder-android`** — contains `app-debug.apk`

### Installing what you download

- **Windows**: the installer isn't code-signed, so SmartScreen will show an
  "unknown publisher" warning — click "More info" → "Run anyway". The portable
  zip needs no install; unzip and run `Reminder.exe`.
- **Android**: the APK is signed with Android's default *debug* key, which is
  fine for installing directly on your own phone but not for the Play Store.
  You'll need to allow "install from unknown sources" for your file manager/browser.
  To publish it on the Play Store instead, generate a real signing key and
  build `assembleRelease` (or `bundleRelease` for an `.aab`) with it.

## Building locally

### Windows desktop (needs Node; NSIS installer needs Windows or Wine)

```
cd electron
npm install
npm start           # run it directly
npm run dist:win     # build installer + portable zip (Windows/Wine only)
```

### Android (needs Node, JDK 17, Android SDK)

```
cd mobile
npm install
npm run build:apk    # syncs web assets into the native project and runs Gradle
# APK lands in mobile/android/app/build/outputs/apk/debug/app-debug.apk
```

If you change anything in `www/`, run `npx cap sync android` (from `mobile/`)
before rebuilding so the native project picks up the new web assets.

## Known limitation: Android background reminders

The reminder engine is a JavaScript timer (`setInterval`) that checks every
5 seconds whether something is due. That works reliably whenever the app is
open and on screen, on every platform. On **Android specifically**, once the
app is backgrounded or the screen locks, the OS will eventually suspend that
timer (this is standard Android WebView/Doze behavior, not a bug in this app),
so a reminder due while the app isn't in the foreground may be delayed until
you reopen it.

Windows (Electron) reminders keep working as long as the app is running,
including minimized to the tray.

Making Android reminders fire reliably in the background would need native
scheduling (`AlarmManager` + a notification, via something like
`@capacitor/local-notifications`) instead of a JS timer — that's a
follow-up, not something this version does.

## Voice

- Windows/Electron uses the browser's built-in `speechSynthesis` API.
- Android uses the device's native text-to-speech engine via
  `@capacitor-community/text-to-speech`, since Android's WebView doesn't
  implement `speechSynthesis`.

Reminders are stored locally on-device (`localStorage`) — nothing is sent
to a server.
