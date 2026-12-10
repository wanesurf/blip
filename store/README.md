# Blip on the Solana Mobile dApp Store

Everything the publisher portal (publish.solanamobile.com) asks for, in the order it asks.

## The form: "Let's add your dApp details"

| Field | What to enter |
| --- | --- |
| App Name | `Blip` |
| Package Name | `xyz.afterhours.blip` |
| Subtitle | `Everyone saw the news. You get the entry.` |
| Description | The text below |
| dApp Icon | `icon-512.png` (512×512, no transparency) |
| Banner | `banner-1200x600.png` (1200×600) |
| Graphic | `graphic-1200x1200.png` (1200×1200, the square picture the store uses if it features the app) |
| Listing Preview | The six files in `screenshots/` (portrait, 9:16, each 1080×1920) |

### Description

```
Blip tells you when something big happens to a coin you follow, and turns it into a trading strategy you can run in three taps.

Follow the coins you care about. Blip notifies you only when it matters: a news story rated highly for that coin, or a price move several times the coin's usual.

Tap it and the AI has already read it: what it means for the coin, whether the price has already moved, and how sure the AI is. Under the read are the market figures it was given, from CoinGecko, so you can check it yourself.

Each read ends in one strategy in plain words: entry, stop, take profit and a time limit. One tap draws it as rules you can see. One more starts it.

Every account starts with practice money: pretend dollars at real prices. If you choose real money, trades run on Phoenix, on Solana, from your own wallet. Blip can only trade. It can't send your money anywhere else.

Sign in with your Seeker wallet, your email or X. Blip is another way into Afterhours (afterhouragent.xyz), so your account, strategies and runs are the same on the phone and on the web.

The AI can be wrong, and says "no trade" when it finds none. Trading with leverage can lose money fast. Nothing in Blip is financial advice.
```

## Text the portal may ask for later

- **What's new in this version:** `First release.`
- **Website:** `https://afterhouragent.xyz`
- **Privacy policy:** `https://afterhouragent.xyz/privacy`
- **Terms:** `https://afterhouragent.xyz/terms`
- **Licence:** `https://github.com/wanesurf/blip/blob/main/LICENSE` (works once the repository is public)
- **Notes for the reviewer:**

```
Blip opens without an account: the News and Coins tabs work straight away.
To start a strategy, sign in: "Connect with Seeker" (Mobile Wallet Adapter, one message to sign), an email code, or X.
A new account comes with practice money (pretend dollars at real prices), so every feature can be tested without funds.
Open a story, press "Draw the rules", then "Start with $50 practice money". The run appears in the Runs tab.
Real-money trading is optional and needs USDC in the user's own wallet.
```

## The pictures

- `icon-512.png` is the app's own icon at the size the store wants.
- `banner-1200x600.png` keeps its lower left corner empty, because the store lays the icon over it.
- `screenshots/` were taken from a preview of the app in a browser, with sample data and the coins' real
  logos, at 1080×1920: the form asks for portrait pictures at 9:16. Captures from a real Seeker are more
  faithful. To take one, with the phone plugged in:

  ```bash
  adb exec-out screencap -p > shot.png
  ```

  A Seeker's screen is taller than 9:16, so make the capture 1080 wide and then cut it to 1920 high. The
  cut is taken evenly from the top and the bottom (macOS):

  ```bash
  sips --resampleWidth 1080 shot.png
  ```

  ```bash
  sips -c 1920 1080 shot.png
  ```

  The store wants at least four, all the same size and all upright.

## The APK

The store takes a release build signed with a key made only for the dApp Store. A debug build, or a build
signed with the debug key, is refused. A local `./gradlew assembleRelease` on an Expo project signs with the
debug key unless it was changed, so sign the APK again with a new key.

Keep the key outside this repository. Every update has to be signed with the same key: if it is lost, the app
can't be updated.

1. Make the key, once. It asks for a password and a few details.

   ```bash
   mkdir -p ~/blip-store-key
   ```

   ```bash
   keytool -genkey -v -keystore ~/blip-store-key/blip-dapp-store.keystore -alias blip -keyalg RSA -keysize 2048 -validity 50000
   ```

2. Find the build tools version on the computer.

   ```bash
   ls ~/Library/Android/sdk/build-tools
   ```

3. Sign the release APK, from `app/`. Put the version from step 2 in place of `36.0.0`.

   ```bash
   ~/Library/Android/sdk/build-tools/36.0.0/apksigner sign --ks ~/blip-store-key/blip-dapp-store.keystore --ks-key-alias blip --out ~/blip-store-key/blip-v1.0.0.apk android/app/build/outputs/apk/release/app-release.apk
   ```

4. Check who signed it. It should show the details typed in step 1, not "Android Debug".

   ```bash
   ~/Library/Android/sdk/build-tools/36.0.0/apksigner verify --print-certs ~/blip-store-key/blip-v1.0.0.apk
   ```

5. Install that exact file on the Seeker and try it before uploading. The copy already on the phone was signed
   with another key, so remove it first.

   ```bash
   adb uninstall xyz.afterhours.blip
   ```

   ```bash
   adb install ~/blip-store-key/blip-v1.0.0.apk
   ```

   Try sign-in with the Seeker wallet, sign-in with email, one notification, and starting a practice run.

The app's version is set in `app/app.json`: `version` is what people see, `android.versionCode` is the number
the store compares. Each update needs a higher `versionCode`. After changing either, run
`npx expo prebuild --platform android` before building, or the build keeps the old numbers.

## The steps on the portal

1. Sign up at publish.solanamobile.com, fill in the publisher profile and pass the identity check (KYC, or
   KYB for a company).
2. Connect the publisher wallet, a Solana wallet in a browser extension. Keep about 0.2 SOL in it. Every
   later update must come from this same wallet.
3. Choose a storage provider (ArDrive is the one the store recommends) and press "Top Up Balance". Without a
   balance the submission fails.
4. "Add a dApp" → "New dApp": fill in the form above and save.
5. Open the app's Home page, press "New Version", upload the signed APK and submit. The wallet asks for
   several signatures in a row. Approve every one: skipping one leaves the submission incomplete.
6. Review usually takes 2 to 5 working days. The answer comes by email.
