# Security

## Reporting a problem

Please report a security problem privately, not in a public issue or pull request.

On this repository's **Security** tab, choose **Report a vulnerability**. That opens a report only the
maintainers can read. Say what you found, how to reproduce it, and what someone could do with it.

The same goes for a problem in the Afterhours API or on afterhouragent.xyz that you find through this app:
report it here.

Never put a real key, a wallet's secret phrase or someone's account details in a report. Describe where it
is instead.

## What is in this repository

This is the Android app only. It holds no API keys: CoinGecko, the AI and Phoenix are all called by the
Afterhours API, which is a separate codebase. The identifiers that are in the app (the Privy app id, the Expo
project id, the API's address) ship in every copy of the app and are not secrets.

Things that must never be committed, and are git-ignored: `.env` files, signing keystores,
`google-services.json`, and Firebase service-account keys.
