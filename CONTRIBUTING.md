# Contributing

Thanks for looking. Blip is the Android app for [Afterhours](https://afterhouragent.xyz); this repository is
the app only.

## What can change here

Anything in the app: screens, wording, how a strategy is drawn, bugs, accessibility, tests.

What the app shows comes from the Afterhours API, which is a separate codebase and not public. If your idea
needs the API to answer differently (another market, another figure in the market check, a different alert),
open an issue and describe it; it can't be done from this repository alone.

## Running it

The [README](README.md#setup) has the setup. Reading the news, the AI's reads and the rules works with no
configuration. Sign-in and notifications are tied to Afterhours' own accounts on other services, so a build of
your own may not be able to sign in. Most of the app can be worked on without it.

## Before you open a pull request

```bash
cd app
npx tsc --noEmit && npm run lint:check && npm run format:check && npm test
```

All four must pass; the same checks run on every pull request.

- Keep a pull request to one change, and say what it does and how you tested it.
- Add or update a test when you change something in `app/src/lib/` that has one.
- Write for the person using the app: plain words on screen, no jargon.
- Don't commit secrets or generated files: no `.env`, no keystores, no `google-services.json`, no
  `app/android/`.

## Licence

By sending a contribution you agree it is licensed under the [Apache License 2.0](LICENSE), like the rest of
the code.
