<img src="store/banner-1200x600.png" alt="Blip. Everyone saw the news. You get the entry." width="100%">

# Blip

> When news hits a coin you hold, everyone sees the same headline at the same time. An alert tells you
> something happened. **Blip tells you whether the move is already priced in, and where you'd act on it:** the
> entry, the stop, the target and how long to wait. Or that there is no trade.
>
> It can tell because it reads every story against [CoinGecko](https://www.coingecko.com) data: the coin's
> price, its week, its volume, and how big this move is for that coin.
>
> Three taps from the buzz on your phone to a plan, with practice money first.

Blip is an Android app for the Solana Seeker. It watches the coins and stocks you follow, tells you the moment
a big story breaks on one or its price jolts, has an AI read what happened, and turns that read into a trading
strategy with a stop that you can start in three taps.

- **Install it:** the APK is on the [releases page](https://github.com/wanesurf/blip/releases/latest).
- **Built for:** the CoinGecko "Long Tail" hackathon, Solana Mobile track. [What was built for it](#built-for-the-hackathon)
  is listed below.
- **Build on it:** Blip is the reference app for Afterhours, the automation layer behind it.
  [Bring that layer into your own app](#build-your-own-on-afterhours).

<p>
  <img src="store/screenshots/screenshot-1-news.png" width="190" alt="News: the lead story and the latest on Phoenix's markets">
  <img src="store/screenshots/screenshot-2-ai-read.png" width="190" alt="The AI's read of a story, ending in one strategy">
  <img src="store/screenshots/screenshot-4-market-check.png" width="190" alt="The market check: the coin's figures from CoinGecko">
  <img src="store/screenshots/screenshot-3-rules.png" width="190" alt="The strategy drawn as rules, with Start">
</p>

## Why it exists

It's late and your phone buzzes: a coin you hold is down 6% in an hour. What happens next is the problem.
You open X to find out why, a chart to see how bad it is, and an exchange to do something about it. Twenty
minutes later the move is over, or you sold in a panic with no plan for what comes after.

Three things go wrong in that moment. Blip is built around them.

- **You hear late, or you hear about everything.** Blip tells you only about what you follow, and only when
  it is big: a story rated highly for that coin, or a price move several times the coin's usual. One coin
  pings you at most every 20 minutes.
- **You can't tell whether it matters.** Tap, and the AI has read it: what it means for the coin, whether the
  price already moved on it, and how unusual the move is. Under the read are the figures it was given, from
  [CoinGecko](https://www.coingecko.com), so you can check it yourself.
- **Acting on it properly takes too long.** The read ends in one strategy in plain words: entry, stop, target,
  time limit. One tap draws it as rules you can see. One more starts it, with practice money first.

Two things set it off, and both go through the same three taps:

- **A headline.** A story about your coin, rated for how much it matters and which way it points.
- **The price itself.** Most moves come with no headline, and small coins have no newsroom at all. Blip rates
  each coin's last hour against that coin's own usual move, so a quiet token moving 4% counts as much as
  bitcoin moving 1.5%. When there is no story, the price is the news.

What it won't do: trade before you press Start, or pretend to be sure. The AI says how sure it is, says "no
trade" when it finds none, and can be wrong. Every account starts with practice money, pretend dollars at real
prices, and that is the default.

Blip is another way into [Afterhours](https://afterhouragent.xyz), not a product of its own. It has no server:
it talks to the Afterhours API, and signs you in to your Afterhours account (the same one as on the web) when
you start a run or turn on notifications. Trades run on [Phoenix](https://phoenix.trade).

## What it does

1. **Open it.** No account needed. News shows the latest stories on everything [Phoenix](https://phoenix.trade)
   lists, crypto and stocks, and the price jolts among them: a coin moving several times its usual hourly
   move, found in [CoinGecko](https://www.coingecko.com)'s prices.
2. **Tap a story.** The story is there in full, with a link to where it was published. The AI reads it
   against the live market and writes what it means and one strategy in words: entry, stop, target, time
   limit. Or it says there is no trade and what it would wait for. Under the read is the market check: the
   coin's figures from CoinGecko, which the AI was given too. Nothing is drafted until you tap.
3. **Draw the rules.** Afterhours turns the words into exact rules and the app draws them as a diagram: what
   opens the trade (what it watches, the rule, the trade with its stop, take profit and time limit) and what
   closes it early. Still no account: a few drafts a day are free.
4. **Sign in to start it.** With email, X, or the phone's own wallet, the same way as on afterhouragent.xyz.
   Same account, same trading wallet, same runs; a new email makes a new account. Pick an amount, practice
   money or real money, and press Start. Afterhours runs the rules on Phoenix.
5. **Pick coins.** Follow up to 20. Picked before signing in, they stay on the phone and join the account at
   sign-in. When a story about one rates highly, your phone tells you: the coin, whether the story reads
   bullish or bearish, its rating, and the headline. A price jolt on one tells you too. One coin pings you at
   most every 20 minutes.
6. **Watch and stop.** Runs shows what each run is worth, what it holds and what it did. A run that holds
   nothing yet says what it is waiting for, in the strategy's own words, and Start now opens the trade at the
   market price instead, with the same stop and take profit. Stop sells what it holds and ends it. Your phone tells you when a run buys, sells or stops.

Trading is on Phoenix only: the news is read for Phoenix's markets, the rules are built for them, and a phone
is only told about coins Phoenix lists.

## Money

- **Practice money** is pretend dollars at real prices. Every account has some, and it is the default.
- **Real money** needs three steps, all in the Wallet tab:
  1. your trading wallet, a Solana wallet that is yours (Privy makes it when you sign in);
  2. letting Afterhours trade from it. Afterhours is added to the wallet with one permission, trading. It can't
     send your money anywhere else;
  3. money in it: USDC to trade with and about 0.03 SOL for network fees, sent to the wallet's address.

  Starting a real-money run moves its budget from the wallet into your Phoenix account. Taking money out is on
  afterhouragent.xyz.

## How it works

```
 Phone (Blip)                         Afterhours API                         Elsewhere
 ────────────                         ──────────────                         ─────────
 sign in with Privy  ───────────────▶ every request carries Privy's token
 pick coins          ───────────────▶ PUT  /me/coin-alerts
 this phone          ───────────────▶ PUT  /me/phone (its push token)
                                      a rated story on a followed coin ────▶ Expo push ──▶ notification
                                      a price jolt on a followed coin  ◀──── CoinGecko /coins/markets
                                                                       ────▶ Expo push ──▶ notification
 News                ───────────────▶ GET  /news?jolts=1         (stories and price jolts)
 tap the notification ──────────────▶ POST /news/:id/idea        (the AI's read, with CoinGecko's market check)
 press Start         ───────────────▶ POST /news/:id/idea/build  (the read as rules, on Phoenix)
                     ───────────────▶ POST /deployments          (practice or real money) ──▶ Phoenix
                                      the run buys, sells, stops ──────────▶ Expo push ──▶ notification
 Runs                ───────────────▶ GET  /deployments, POST /deployments/:id/kill
```

This repo is the app only. The Afterhours side (rating stories and price moves, the AI's read, turning it
into rules, running them, alerts to the phone) is the Afterhours API, a separate codebase that is not public.

## Build your own on Afterhours

Blip is a reference app. It has no server and no trading logic of its own: every screen is one or two requests
to Afterhours, which does the reading, the rules, the running and the alerts. The same layer can sit behind
another app: a wallet, a news app, an exchange's own front end.

The layer has five steps. An app can use all of them or only some.

| Step       | What your app gets                                                      | Where it is in Blip          | The request                                       |
| ---------- | ----------------------------------------------------------------------- | ---------------------------- | ------------------------------------------------- |
| **Signal** | Stories and price jolts on the markets you choose                       | News                         | `GET /news`                                       |
| **Read**   | An AI read of one story or move, with the market check                  | A story                      | `POST /news/:id/idea`                             |
| **Rules**  | That read as exact rules: entry, stop, target, time limit, as a diagram | "Draw the rules"             | `POST /news/:id/idea/build`                       |
| **Run**    | The rules running on practice or real money, and a way to stop them     | Start, and the Runs tab      | `POST /deployments`, `POST /deployments/:id/kill` |
| **Notify** | A message when a followed coin moves or a run trades                    | Notifications, the Coins tab | `PUT /me/coin-alerts`, `PUT /me/phone`            |

Every request Blip makes to Afterhours is in one file of 150 lines, [`app/src/lib/api.ts`](app/src/lib/api.ts).
The rest of the app is screens, sign-in and notifications.

The Afterhours API is not open to everyone yet; access is arranged app by app. To bring this layer into your
product, contact Helwan Mandé on X: [@helwan_mande](https://x.com/helwan_mande).

## How the CoinGecko API is used

CoinGecko's data does four jobs in Blip. Every request is made by the Afterhours API, so the API key never
ships in the app; Blip shows the result with the credit "Data by CoinGecko", linked to CoinGecko.

**Price jolts.** Afterhours polls CoinGecko's `/coins/markets` for the markets Phoenix lists: the price, the
last hour's change and a week of hourly prices. From the week it works out what a usual hour looks like for
each coin and rates the last hour against that, because the same move is a lot for bitcoin and nothing for a
small token. A move far outside a coin's usual is listed in News next to the stories, and the biggest go to
the phones of the coin's followers. Tapping one has the AI read the move the way it reads a story.

**The market check.** When the AI reads a story or a jolt, it is given the coin's spot market from CoinGecko,
and the same figures are drawn under the read: rank, market cap, a day's volume and what share of the market
cap that is, the moves over 1 hour, 24 hours and 7 days, the 7-day range with the week as a line, and the
coin's usual hourly move.

**The market on a run.** A run's screen shows the same card for the market the run trades, as it is now: the
week as a line, the three moves, market cap and volume. It is there while the run waits for its entry and
while it holds a position.

**The coin list.** Each coin on the Coins tab shows its CoinGecko rank and its last 7 days as a small line,
next to Phoenix's price and 24-hour move. Afterhours asks CoinGecko for the whole Phoenix list in one request
and keeps the answer five minutes.

Phoenix lists tokenized stocks as well as coins, and a stock's ticker is often some unrelated token's symbol
too (COIN, HOOD, NET). Afterhours checks CoinGecko's price against Phoenix's before using a row, so a read
never shows another token's figures. Oil, gold and currencies have no match on CoinGecko and get no market
check.

Where to see it in this repo:

- `app/src/lib/api.ts`: the four requests that carry CoinGecko's data (`GET /news?jolts=1`,
  `POST /news/:id/idea`, `GET /deployments/:id/market-check` and `GET /markets/phoenix/coingecko`), and
  `app/src/lib/types.ts` for their shapes (`PriceJolt`, `MarketCheck`, `RunMarket`, `CoinBrief`).
- `app/src/lib/market-check.ts`: wording for a jolt, the 7-day range and the rank, and the week's line.
- `app/src/ui/market-check.tsx`: the market check card and the "Data by CoinGecko" credit.
- `app/src/ui/blip.tsx`: the jolt at the top of News and the jolt's row in the list.
- `app/src/app/run/[id].tsx`: the market card on a run.
- `app/src/app/(tabs)/coins.tsx`: the rank and the week's line on each coin's row.

## How Solana Mobile is used

Blip is a native Android app, started from Solana Mobile's `expo-kit-wallet` template (Expo, `@solana/kit`,
`@wallet-ui/react-native-kit`). It is not a wrapped website.

**Connect and sign, through Mobile Wallet Adapter.** On the sign-in sheet, "Connect with Seeker" (on any other
Android phone it reads "Connect a wallet") opens the phone's own wallet through Mobile Wallet Adapter: Seed
Vault on a Seeker, or whatever wallet app the phone has. Blip asks it for two things:

1. to connect, which gives the wallet's address;
2. to sign one message, a Sign-In With Solana message naming afterhouragent.xyz.

The signature signs you in to your Afterhours account. Someone who made their account with a wallet on the web
lands in the same account on the phone. The wallet is asked to sign that message only, never a transaction.

**A Seeker is recognised.** The phone's model tells Blip it is a Seeker, and the button then carries Solana
Mobile's mark and the Seeker's name.

**Trades settle on Solana.** A real-money run trades on [Phoenix](https://phoenix.trade), on Solana mainnet,
from the account's trading wallet: a Solana wallet that is yours, which you allow Afterhours to trade from and
nothing else.

**It only makes sense on a phone.** The product is the notification: the phone tells you when a coin you
follow has a big story or a price jolt, and when a run of yours buys, sells or stops.

**The dApp Store.** `store/` holds the listing for the Solana Mobile dApp Store: the text, icon, banner and
screenshots, and how the release APK is signed.

Where to see it in this repo:

- `app/src/lib/seeker-wallet.ts`: connect, sign the message, sign in.
- `app/src/app/_layout.tsx`: `MobileWalletProvider`, with how Blip names itself to the wallet.
- `app/src/ui/sign-in.tsx`: the sign-in sheet and the "Connect with Seeker" button.
- `app/src/lib/auth.tsx`: the trading wallet and the permission to trade from it.

## Built for the hackathon

Afterhours existed before the hackathon: accounts, its news feed, strategies as rules, and practice and
real-money runs on Phoenix. Everything below was built from 1 December 2026.

- **This whole repository.** The app's first commit is from 5 December 2026.
- **In the Afterhours API, for the app:**
  - an AI read of a single story, and that read turned into rules with their diagram, with no account needed;
  - following coins, and notifications to the phone for a followed coin's big stories and for a run's trades;
  - price jolts from CoinGecko's prices, listed in News and sent to followers' phones;
  - the market check from CoinGecko on every read and on every run;
  - CoinGecko's rank and week of prices on the coin list;
  - "Start now" on a run that is still waiting for its entry.

## Setup

```bash
cd app
npm install
cp .env.example .env
npm run android
```

`npm run android` builds a development client and runs it on an emulator or a connected phone. The app needs a
development build (not Expo Go): sign-in uses native modules.

Built like this, the app reads the news, the AI's reads and the rules from the Afterhours API with no further
setup. Sign-in and notifications are tied to accounts on other services, and a copy of the app needs its own:

- **Sign-in** uses Afterhours' Privy app, which is set up for this app's package name and URL scheme.
- **Notifications** need an Expo project and a Firebase project. `google-services.json` is not in this
  repository; without it the app builds and runs, and Android gives it no push token.

The two sections below are how those are set up for a build.

### Sign-in (Privy)

Blip uses the **same Privy app** as afterhouragent.xyz, so accounts are shared. In the
[Privy dashboard](https://dashboard.privy.io), under that app:

1. Add a **client** for this app (Clients) and put its id in `EXPO_PUBLIC_PRIVY_CLIENT_ID` (or `app.json`,
   `extra.privyClientId`).
2. Allow the app's identifier `xyz.afterhours.blip` and its URL scheme `blip` for that client, so email codes
   and the X sign-in can come back to the app.

The app id is in `app.json` (`extra.privyAppId`); `EXPO_PUBLIC_PRIVY_APP_ID` overrides it.

### Notifications

Push goes through Expo and, on Android, Firebase Cloud Messaging:

1. `npx eas-cli login`, then `npx eas-cli init` in `app/`. Put the project id in `.env` (`EAS_PROJECT_ID`) or
   `app.json` (`extra.eas.projectId`), and your Expo account in `EXPO_OWNER` (or `owner`).
2. In the [Firebase console](https://console.firebase.google.com), add an Android app with the package
   `xyz.afterhours.blip` and download its `google-services.json` into `app/` (or set `GOOGLE_SERVICES_JSON`).
3. In Firebase, Settings > Service accounts > Generate new private key, and upload that JSON to Expo:
   `npx eas-cli credentials` > Android > Google Service Account > FCM V1. Don't commit it.
4. Rebuild, sign in, and tap Turn on notifications. If the Expo project requires push access tokens, set
   `EXPO_ACCESS_TOKEN` on the Afterhours API.

### A release build

```bash
cd app
npx expo prebuild -p android
cd android && ./gradlew assembleRelease
```

## Checks

```bash
cd app
npx tsc --noEmit && npm run lint:check && npm run format:check && npm test
```

## Contributing and security

[CONTRIBUTING.md](CONTRIBUTING.md) says how to send a change. Found a security problem? Please report it
privately: [SECURITY.md](SECURITY.md).

## License

The code is under [Apache-2.0](LICENSE). Some files in the repository are not the project's to license (the
typeface, other companies' logos, the film's music): [NOTICE](NOTICE) lists them.

Blip shows news and AI opinions, not financial advice. A strategy drafted by AI can be wrong. Practice money
is pretend. Real-money runs can lose money; you start each one yourself and can stop it at any time.
