# The Seashell Dime Game

A standalone, offline-first app based on Dr. Marsha M. Linehan's DBT Interpersonal Effectiveness Dime Game. Everything runs locally with Web Audio API synthesis and `localStorage` persistence—no backend server, database, or API keys (`GEMINI_API_KEY`) are required.

## Run Locally (Web / PWA)

```bash
npm install
npm run dev
```

Build the production web bundle (`dist/`):

```bash
npm run build
npm run preview
```

## Wrap with Ionic Capacitor (Android / iOS)

All Capacitor prerequisites are already configured and synced:
- `capacitor.config.json` (`appId: com.seashelldimegame.app`, `webDir: dist`, `androidScheme: https`)
- `@capacitor/core`, `@capacitor/cli`, `@capacitor/android`, `@capacitor/ios`, `@capacitor/app` (hardware back button + background audio pause), `@capacitor/status-bar` (light/dark status bar sync)
- Native `android/` project generated with branded launcher icons and splash screens
- `viewport-fit=cover` + safe-area inset classes (`pt-safe` / `pb-safe`)

### Build Android APK / AAB

1. On a machine with Android Studio / Android SDK and JDK 17+:
   ```bash
   npm install
   npm run cap:android
   npm run cap:open:android
   ```
   Or build directly via Gradle from `android/`:
   ```bash
   cd android && ./gradlew assembleDebug
   ```

### Add iOS (macOS + Xcode)

```bash
npm install
npx cap add ios
npm run cap:ios
npm run cap:open:ios
```
