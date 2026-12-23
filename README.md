# Tanyao

A single-player trainer that prepares people to play riichi mahjong with a real
set. You draw and discard alone until you complete a hand or run out of draws.
It is a trainer, not a game client.

The requirements are in [issue #1](https://github.com/zanlib0/tanyao/issues/1).

## Running it

Needs Node 26 and npm.

```sh
npm ci
npm run dev        # http://localhost:5173/tanyao/
npm run build      # static site in dist/, served from /tanyao/
npm run preview    # serve the build at http://localhost:4173/tanyao/
```

## Checks

```sh
npx playwright install chromium   # once, for the browser tests
npm run check                     # everything below
```

`check` runs `lint`, `typecheck`, `test` (Vitest) and `build` side by side, then
the Playwright tests against the build. `npm run test:e2e` builds and runs the
browser tests alone.

## Layout

- `src/rules/`: the rules, in pure TypeScript with no React, DOM, clock or
  unseeded randomness. The UI contains no rules.
- `src/`: the React app. `src/tiles/` holds the `Tile` component and the art.
- `tiles.html`: every tile and state, under `npm run dev` only, at
  http://localhost:5173/tanyao/tiles.html. Browser tests for development-only
  pages are named `*.dev.spec.ts`.
- `e2e/`: browser tests.

## Tile art

Tile SVGs are from
[FluffyStuff/riichi-mahjong-tiles](https://github.com/FluffyStuff/riichi-mahjong-tiles),
public domain (CC0). See `src/tiles/art/SOURCE.md`.
