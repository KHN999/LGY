# LGY staff app (Android)

Expo SDK 58 / React Native app for shop staff. It talks to the same NestJS API
as the website, so both can be used side by side: a sale made in the app shows
up on the website and the other way round. Standalone project with its own
`npm install` (excluded from the pnpm workspace).

## What is in the app

- Login (Bearer token kept in the phone's secure storage)
- Home: today's sales, money received and expenses; recent activity
- Sell: buyer → items (quantity, then price, on a keypad) → payment → done
- Today's history with filters
- More: switch shop, open the website for screens not built yet, log out

Everything else (receive money, expenses, debts, send to shop, cuts, washes,
stock, daily close, edits and cancels) opens the website for now.

## Shop

The app sends the chosen shop in an `x-lgy-shop` header (the website uses the
`lgy_shop` cookie). Pick the shop under More. Data lives in **Test** today.

## Run on a phone or emulator

```bash
cd apps/staff-native
npm install
npx expo run:android            # debug build on a connected phone / emulator
```

Point a debug build at a local API (emulator reaches the Mac at 10.0.2.2):

```bash
EXPO_PUBLIC_API_BASE=http://10.0.2.2:4111/api npx expo run:android
```

Quick look in a browser (testing only):

```bash
EXPO_PUBLIC_API_BASE=http://localhost:4111/api npx expo start --web --port 8099
```

The local API must allow that origin: start it with `WEB_ORIGIN=http://localhost:8099`.

## Install on staff phones

Expo project: `@khn122/lgy-staff`. The signing key lives on Expo's servers, so
every build (cloud or local) is signed the same and installs over the old one.

```bash
# Cloud build (free tier queue can be ~25 min):
npx eas-cli@latest build -p android --profile preview
# Local build on the Mac (~7 min). Gradle needs more memory than the default,
# so point it at a Gradle home whose gradle.properties has
# org.gradle.jvmargs=-Xmx4096m -XX:MaxMetaspaceSize=1536m
GRADLE_USER_HOME=<that folder> JAVA_HOME=/opt/homebrew/opt/openjdk@17 \
  npx eas-cli@latest build -p android --profile preview --local --output lgy-staff.apk

# Screen/logic changes: publish an update, no reinstall (phones get it on next open)
npx eas-cli@latest update --branch preview --message "what changed"
```

Updates only reach APKs with the same app `version` (runtime policy `appVersion`).
Bump `version` in app.json whenever a native module or app config changes, and
ship a new APK for it.

## Code layout

- `src/app/` routes (Expo Router): `login`, `(tabs)/index|history|more`, `sell`
- `src/features/sell/` the sell steps
- `src/components/ui.tsx` the component kit (Screen, Card, ListRow, Button, Segmented, Chip, Field…)
- `src/lib/theme.ts` colours, five text sizes, spacing, control heights — no ad-hoc values in screens
- `src/lib/api.ts` API client (token + shop header), `auth.tsx` session, `today.ts` today's activity

Before committing: `npx tsc --noEmit`.
