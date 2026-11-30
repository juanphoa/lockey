# Lockey (Dot Pocket) handover

This is the source currently live at https://lockey.juanphoa.com (same Worker also at https://dot-pocket.juan-166.workers.dev).

The key and color already change after every 3 finished patterns (`src/lib/scales.ts`, `const RUN = 3`). Saved drawings still count toward that.

## Run locally

```sh
npm ci
npm run dev
```

The dev server listens on port 8080.

## First change to make

In the middle row where the number currently is, add a color/scale selector carousel:

- The middle color is the selected one and should appear slightly bigger.
- When the number is showing, it should appear inside the circle.
- Swipe or tap to select a color.
- The carousel should snap, so the selected color does not have to be positioned exactly in the middle by hand.

Let Juan preview this locally in Cursor and tweak the snap and size until it feels right. Do not deploy to lockey.juanphoa.com until he says the carousel feels right.

## Production hosting (do not change unless asked)

- Cloudflare account: Juan@fwah.com's Account (`16629be0f402cfc8832fbe2cb0ddbd2f`)
- Worker: `dot-pocket`
- KV namespace: `dot-pocket` (`235016e1d920447f8bd3259615afc083`), bound as `FILES`
- Custom domain: lockey.juanphoa.com
- Leave the workers.dev URL in place
- Do not transfer the juanphoa.com registration
- Do not invent a DKIM key or change email DNS
