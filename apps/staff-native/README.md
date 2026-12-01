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

Builds and over-the-air updates go through EAS (needs an Expo account):

```bash
npx eas-cli@latest build -p android --profile preview   # installable APK link
npx eas-cli@latest update --branch preview               # JS-only changes, no reinstall
```

## Code layout

- `src/app/` routes (Expo Router): `login`, `(tabs)/index|history|more`, `sell`
- `src/features/sell/` the sell steps
- `src/components/ui.tsx` the component kit (Screen, Card, ListRow, Button, Segmented, Chip, Field…)
- `src/lib/theme.ts` colours, five text sizes, spacing, control heights — no ad-hoc values in screens
- `src/lib/api.ts` API client (token + shop header), `auth.tsx` session, `today.ts` today's activity

Before committing: `npx tsc --noEmit`.
