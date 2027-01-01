# SHEEP POP! 2027

A playable New Year card. Steer the sheep, knock **2027 HAPPY NEW YEAR.** off the poster, and see what rises.

**Play: https://sheep-pop.nacre8s.workers.dev**

![SHEEP POP!](site/og.png)

## Play

| Move | Touch / mouse | Keyboard |
| --- | --- | --- |
| Run | Drag | Arrow keys / WASD |
| Aimed hop | Tap a letter | |
| Throw | Flick | |
| Charge | Hold the sheep | Hold Space |

Japanese by default. Add `?lang=en` for English. There are a few hidden surprises.

## Run it

No dependencies to install for the page itself; `site/` is plain HTML, CSS and JavaScript.

```sh
npm run dev      # local preview with Wrangler
npm run deploy   # build and publish to Cloudflare
```

## Deploy from GitHub to Cloudflare

1. In Cloudflare, create a Worker by importing this repository. The Worker name must be `sheep-pop`, or change `name` in `wrangler.jsonc` to match.
2. Build command: `npm run build`. Deploy command: `npx wrangler deploy`.
3. Every push to `main` is published automatically. If the address changes, set the build variable `SITE_URL` so the preview image on X and LINE keeps working.

## Tuning

The numbers that change the feel are in `TUNE` at the top of `site/main.js`.

## Credits

Made with Love, Yohan. Playful type inspired by [moji.dance](https://moji.dance/).
Built with [Three.js](https://threejs.org/) (MIT). Montserrat, Anton and Noto Sans JP (SIL OFL 1.1).
