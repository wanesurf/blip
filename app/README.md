# Blip app

The Android app (Expo, expo-router). It has no server of its own: it signs in with Privy and calls the
Afterhours API. See the [README at the root](../README.md) for what it does and how to set it up.

```bash
npm install
cp .env.example .env
npm run android
```

- `src/app/`: screens. Tabs: News, Coins, Runs, Wallet; plus a story (the AI's read, the rules as a diagram,
  and Start), a run, the notification ask, and the sign-in sheet. The app opens signed out; the sheet comes up
  where an account is needed (starting a run, notifications).
- `src/lib/`: `api.ts` (the Afterhours API), `auth.tsx` (Privy: the account and its trading wallet),
  `seeker-wallet.ts` (sign in with the phone's wallet), `push.ts` (notifications), `setup.ts` (the steps to real
  money, pure and tested), `follow.ts` (the coins picked before sign-in), `diagram.ts` (where each box of the
  strategy diagram goes, pure and tested), `queries.ts`.
- `src/ui/`: `theme.ts` (colors and type), the kit (buttons, cards, the bottom button bar, the dark "glass"
  panel), `diagram.tsx` (draws the strategy), the shared pieces (a story, a run, a coin's logo), the bot faces.

Checks: `npx tsc --noEmit`, `npm run lint:check`, `npm run format:check`, `npm test`.
