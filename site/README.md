# The Blip website

The page at [blip.afterhouragent.xyz](https://blip.afterhouragent.xyz). One HTML file, no build step, no
JavaScript libraries, and no requests to other sites: the fonts and images are in `assets/`.

## Look at it

```bash
npx serve site
```

Or open `site/index.html` in a browser.

## Publish it

Any static host works. Point it at this folder, with no build command:

- **Vercel or Netlify:** import the repository, set the root directory to `site`, leave the build command
  empty.
- **GitHub Pages:** publish the `site` folder with a Pages workflow.

Then add `blip.afterhouragent.xyz` as a custom domain on the host, and create the CNAME record it asks for
where the `afterhouragent.xyz` domain is managed.

## Change it

- The words and layout are in `index.html`. The colours at the top of its stylesheet are the app's own
  (`app/src/ui/theme.ts`).
- The phone screens in `assets/img/shot-*.webp` are the app itself with sample data, 630 by 1404 pixels: the
  shape of the Seeker's screen, with a status bar drawn above the app and a gesture bar below it. Replace a
  file to change a screen.
- The phone around them, `assets/img/seeker-frame.webp`, is cut from "Seeker Press 23" in Solana Mobile's
  Seeker press kit, with the screen left open. `seeker-back.webp` is the back of the phone, cut from "Seeker Press 3"
  in the same kit: the phone shows it first, then turns round.
- `og.png` is the picture shown when the link is shared.
