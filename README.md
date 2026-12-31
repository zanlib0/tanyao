# Tanyao

A single-player trainer that prepares people to play riichi mahjong with a real
set. You draw and discard until you complete a hand or run out of draws; in the
last two levels three opponents discard too, and you can win from their
discards, but they do not play. It is a trainer, not a game client.

The requirements are in [issue #1](https://github.com/zanlib0/tanyao/issues/1).

## Running it

Needs Node 26 and npm.

```sh
npm ci
npm run dev        # http://localhost:5173/
npm run build      # static site in dist/, served from the root
npm run preview    # serve the build at http://localhost:4173/
```

Every page has an address of its own:

| Address | Page |
| --- | --- |
| `/` | the home screen: the road through the chapters and the levels |
| `/?level=riichi&seed=123` | a hand, dealt again |
| `/?level=riichi&seed=123&moves=d3` | that hand, after the moves (`src/rules/moves.ts`) |
| `/welcome` | Welcome, the first stop on the road |
| `/basics` | the basics |
| `/efficiency` | tile efficiency |
| `/baby` | playing Baby with a real set |
| `/junior` | what Junior changes from Baby |
| `/dora` | dora and uradora |
| `/junior/yaku` | the yaku Junior adds |
| `/family` | what Family changes from Junior: furiten and the closed Kan |
| `/family/yaku` | the yaku Family adds |
| `/riichi` | what Riichi changes from Family: winds, seats, the wall and the deal |
| `/riichi/kan` | open and added Kan, and what every Kan does |
| `/riichi/yaku` | the yaku Riichi adds |
| `/riichi/game` | a whole game: payouts, who deals next, counters, draws and how it ends |
| `/strategy` | a strategy guide, optional, after playing Riichi |
| `/credits` | the sources Tanyao is based on, linked from the foot of the home screen |
| `/tiles`, `/tiles/dragons`, `/tiles/winds` | the tiles with their mnemonics: the characters, the dragons, the winds |
| `/tiles/drill`, `/tiles/dragons/drill`, `/tiles/winds/drill` | the memory drill for each |
| `/scoring` | scoring one hand, from its yaku to who pays |
| `/scoring/han` | counting han: an order to scan the hand in, and the limits |
| `/fu` (or `/fu/hands`) | counting fu |
| `/fu/pieces/drill`, `/fu/hands/drill` | the fu of one piece, and of a whole hand |
| `/fu/points` | from fu and han to points |
| `/fu/points/drill` | the points drill |

The level is `baby`, `junior`, `family` or `riichi`. Any other address shows the
road.

The site is deployed on Netlify, where `public/_redirects` serves the app at
every address. Netlify serves a file that exists ahead of that rule, so the build
must not come to hold one with a page's name, such as `tiles.html`.

## Preview card

A link to the app shows a picture, a title and a description, from the tags in
`index.html`. The picture is `public/preview-card.png`, committed rather than
built, and drawn by `src/dev/previewCard.tsx` with the app's tiles and cloth. Its
hand is in `src/dev/previewCardHand.ts`; if that changes, change the picture's alt
text too. To make the picture again, with `npm run dev` running:

```sh
npx playwright screenshot --viewport-size=1200,630 --wait-for-timeout=2000 \
  http://localhost:5173/preview-card.html public/preview-card.png
```

## Checks

```sh
npx playwright install chromium   # once, for the browser tests
npm run check                     # everything below
```

`check` runs `lint`, `lint:css`, `typecheck`, `test` (Vitest) and `build` side by side, then
the Playwright tests against the build. `npm run test:e2e` builds and runs the
browser tests alone. Their servers take free ports, so several checkouts can
run them at once; within one checkout, runs share `dist/` and `test-results/`, so
run one at a time.

CI runs `npm run check:fast`, which is `check` without the browser tests, on pull
requests and on master. The whole `check` runs when a
`full-check-*` tag is pushed, which a night shift does when it wraps up.

## Layout

- `src/rules/`: the rules, in pure TypeScript with no React, DOM, clock or
  unseeded randomness. The UI contains no rules.
- `src/screens/`: the home screen (`Road`), the credits page it links to (`Credits`), the chapters along it as data
  (`chapters`), the pages to read (`Welcome`, `Basics`, `Efficiency`, `BabyTable`,
  `JuniorTable`, `Dora`, `JuniorYaku`, `FamilyTable`, `FamilyYaku`, `RiichiTable`, `RiichiKan`, `RiichiYaku`, `RiichiGame`, `Strategy`, `ScoringHand` and `CountingHan`, built on `components/GuidePage`), the memory drill (in `Drill`, with the guide to the tiles) and the guides and drills of
  Hand scoring (in `FuDrill`; the drills share `DrillParts`, and `TypedRound` is a
  round answered with a number or two), and the
  table with its river, hand, result and the discard review that opens from it.
  `src/components/` holds the smaller parts, `src/tiles/` the `Tile` component,
  the art and the shapes the memory drill and its guide trace over it (`Tracing`).
  `src/App.tsx` chooses between the screens by the address, with wouter.
- `src/game/`: the round in React state (`useRound`), the order the player keeps
  their hand in (`order`), the URL, what the browser remembers and test walls
  (`session`), what is shown after a discard that was not the best
  (`useFeedback`), the history entries of the review (`useReviewHistory`),
  and the hand kept through a reload
  (`restore`, written by `address`).
- `src/styles/tokens.css`: colour, type, space, shadow, tile geometry ratios,
  stacking order and motion. Every other stylesheet takes them from there.
  `src/styles/index.css` declares the cascade layer order (`tokens`, `base`,
  `components`, `screens`, `motion`).
- `src/motion/travel.ts`: moves tiles between places. Any element with
  `data-piece` (see `Piece`) travels when its position changes. Animations that
  CSS can do alone are in `src/styles/motion.css`.
- `src/motion/pay.ts`: moves points from the players who pay to the winner.
- `src/motion/drag.ts`: rearranging the hand by dragging, with mouse or touch.
- `tiles.html`: every tile and state, under `npm run dev` only, at
  http://localhost:5173/tiles.html. Browser tests for development-only
  pages, or that need the development server, are named `*.dev.spec.ts`.
- `e2e/`: browser tests, run across three Playwright projects: `chromium`
  (desktop, all functional/routing/viewport specs), `phone` (360×740 with touch,
  `*.phone.spec.ts`), and `dev` (development server, `*.dev.spec.ts`).

## Adding a chapter

Add an entry to `src/screens/chapters.tsx`, before the level that needs it: its
id, name, address and page. The road, the address and the way on from the page
before it all follow. The optional Hand scoring part, which has no level, is
`SCORING` there. The page is given `next`, the way on to the stop after it,
to put at its end. An optional chapter goes in `EXTRAS` there, after the level:
nothing leads on to it or from it.

## Adding a level

The levels are data in `src/rules/levels.ts`, and every one listed there can be
played. A new one also needs its yaku in `YAKU_RULES` (`scoring.ts`) and
`YAKU_REFERENCE` (`reference.ts`), and any new moves in `round.ts`. A yakuman is
a rule with `yakuman: true`: it stands alone, without ordinary yaku or dora.
Tests check that each level has every entry.

## Animations in browser tests

Browser tests run with reduced motion, set in `playwright.config.ts`, so that they
are quick and do not depend on timing. A test about movement, or about presses
during it, turns animations on before loading the page:
`await page.emulateMedia({ reducedMotion: 'no-preference' })`. A few whole hands
are played that way too.

## Chosen tiles in browser tests

Set `window.tanyaoTest = { deals: [{ hand: '345p666s789s9p', draws: '9p' }] }`
with `page.addInitScript` before loading `?level=baby&seed=1`. Each hand played
takes the next deal; the last one repeats. In Family and Riichi, `draws` are the
player's alone and `opponents` are the opponents' discards, three to a turn.
Nothing in the interface reads it.

## Tile art

Tile SVGs are from
[FluffyStuff/riichi-mahjong-tiles](https://github.com/FluffyStuff/riichi-mahjong-tiles),
public domain (CC0). See `src/tiles/art/SOURCE.md`.

## Fonts

BIZ UDPGothic, bundled from `@fontsource/biz-udpgothic` under the SIL Open Font
License. The licence ships in `public/licences/`.
