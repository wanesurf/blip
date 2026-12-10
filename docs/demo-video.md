# Demo video script

Under three minutes, filmed on a Seeker. The voiceover is about 265 words, a little under two minutes of
talking, which leaves a minute of quiet for taps, loading and the diagram building.

The story in one line: **your coins move, Blip tells you why, and what to do about it.**

## The animated film

`video/` holds a 30-second animated version of this story, made with [HyperFrames](https://hyperframes.heygen.com)
(HTML and one GSAP timeline, rendered to MP4). It opens on the CoinGecko API and Solana Mobile logos, then the
News robot carries it: it sees SOL fall at night, sends the notification, and walks through the read, the market
check, the rules, sign-in, the run and the headlines.

```bash
cd video
npm install
npm run assets
npm run render
```

- Every phone screen in it is the real app, rendered from this repo's code in a browser with sample data
  (the SOL prices, the read and the run are examples, not a recording of a live market).
- It is cut to 120 beats a minute: taps, the notification and the logo land on half-second marks, so a
  120 BPM track lines up with it.
- The music, `video/assets/music/bed.mp3`, was generated with MusicGen (small), whose weights are licensed
  CC BY-NC 4.0. Swap the file for a track you hold the rights to before any commercial use; keep it
  30 seconds long at 120 BPM and the cut still fits.
- The opening logos are in `video/assets/logos/`. The CoinGecko API logo is cut from the banner in CoinGecko's
  public API repository, and the Solana Mobile wordmark comes from Solana Mobile's public docs site. Both belong
  to their owners. To show the Seeker's own wordmark instead, replace `solana-mobile.png` with it.
- It has no voice.
- It does not show the wallet being approved on a Seeker. That still has to be filmed on the phone and can be
  cut in after the "Connect with Seeker" beat.

## Shots

| Time | On screen | Voiceover |
| --- | --- | --- |
| 0:00 | The Seeker's lock screen. A Blip notification arrives: "SOL · ▼ down 6.2% in an hour". | It's late. A coin you hold just dropped six percent in an hour. This is normally where you open three apps and guess. |
| 0:12 | Tap the notification. Blip opens on the move, the robot thinking for a second, then the read: "Bearish for SOL", a paragraph, "How sure the AI is". | With Blip it's one tap. By the time the app opens, the AI has read the move: what it means, and how unusual it is for this coin. |
| 0:30 | Scroll to Market check. Hold on the week's line, the three moves, market cap and volume. Tap "Data by CoinGecko" so the coin's page opens, then come back. | Underneath is what the AI was given, so you can check it: the week, the last hour, day and week, and how much of the coin trades. All of it from CoinGecko. |
| 0:50 | Scroll to The strategy. Read the sentence. Tap **Draw the rules**. The diagram builds: what it watches, the rule, the trade with its stop, take profit and time limit, then what closes it early. | The read ends in one strategy, in plain words. One tap turns it into exact rules you can see: what opens the trade, its stop, its target, and what closes it early. |
| 1:15 | Tap **Sign in to start it**. Tap **Connect with Seeker**. The Seeker's wallet asks to connect and to sign; approve both. Back in Blip, signed in. | The first time, you sign in with the Seeker's own wallet. One signature, no password. |
| 1:32 | Tap **Start with $50 practice money**. The run screen opens: "Worth now", "Holding now", "What it did". | Then you start it, with practice money: pretend dollars at real prices. Afterhours runs the rules on Phoenix, and your phone tells you when it buys, sells or stops. |
| 1:50 | Go to News. Scroll: stories with "Bullish 72" and "Bearish 78", and a "Price move" row among them. Tap a story, show its read for two seconds. | Two things set this off. A headline about your coin, rated for how much it matters. Or the price itself, because most moves come with no headline, and small coins have no newsroom at all. |
| 2:10 | Go to Coins. Follow two coins and one stock. | You pick what you care about, coins and stocks. Blip stays quiet about the rest. |
| 2:22 | A simple card, or the README section "How the CoinGecko API is used". | Each coin is judged against its own usual move over the week, from CoinGecko's prices. So a quiet token moving four percent counts as much as bitcoin moving one and a half. The key stays on our server, never in the app. |
| 2:42 | Back on the run screen, then the Blip icon. | Your coins move. Blip tells you why, and what to do about it. |

## Before filming

- **Install the APK fresh** and film from the first launch at least once: the contest asks that wallet
  connect and sign work straight after install.
- **Show the wallet sign-in in full**: the connect prompt, the signature prompt, and Blip signed in after.
- **Keep "Data by CoinGecko" on screen** whenever CoinGecko's figures are: the jolt at the top of News, the
  jolt's row, and the market check.
- **Say once that the AI can be wrong** if the cut has room; the app says it under every strategy.

## What can't be staged

- **A price jolt happens when it happens.** One only shows in News when a coin Phoenix lists moves far outside
  its usual, and only the biggest reach a phone. A jolt stays listed for a while after, so film the News list
  and the read once one has appeared.
- **A notification can't be sent on demand either.** Follow several volatile coins a day or two ahead and
  record the screen when one arrives, or film the lock-screen shot separately once one is there.
- **A stock's market check can be missing**, and oil, gold and currencies never have one, because CoinGecko
  has no matching coin. Use a crypto coin for the read in the video.
