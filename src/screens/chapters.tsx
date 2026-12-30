/** The road from the first tile to full riichi, as data. A new chapter is a new entry. */
import type { ComponentType, ReactNode } from 'react';
import { PointStickArt } from '../components/PointSticks';
import { DRILL_SETS, getLevel, LEVELS, parseTiles, type LevelConfig, type LevelId, type TileKind } from '../rules';
import { Tile } from '../tiles/Tile';
import { BabyTable } from './BabyTable';
import { Basics } from './Basics';
import { CountingHan } from './CountingHan';
import { Dora } from './Dora';
import { MemoryDrill, TileGuide } from './Drill';
import { Efficiency } from './Efficiency';
import { FamilyTable } from './FamilyTable';
import { FamilyYaku } from './FamilyYaku';
import { CountingFu, FuHandsDrill, FuPiecesDrill, FuToPoints, PointsDrill } from './FuDrill';
import { JuniorTable } from './JuniorTable';
import { JuniorYaku } from './JuniorYaku';
import { RiichiGame } from './RiichiGame';
import { RiichiKan } from './RiichiKan';
import { RiichiTable } from './RiichiTable';
import { RiichiYaku } from './RiichiYaku';
import { ScoringHand } from './ScoringHand';
import { Strategy } from './Strategy';
import { Welcome } from './Welcome';

/** What a guide page is given by the app. */
export interface PageProps {
  /** The stop after it, to put at the end of the page. */
  next: ReactNode;
  /** Back to the road. */
  onLeave: () => void;
}

export interface Chapter {
  /** Kept in the browser once the stop has been ticked, so it must not change. */
  id: string;
  name: string;
  /** Tells it from others of the same name. */
  topic?: string;
  /** Its addresses. The road leads to the first. */
  paths: readonly [string, ...string[]];
  /** Makes the stop a drill: a small picture of what it asks about. */
  drill?: ReactNode;
  Page: ComponentType<PageProps>;
}

/**
 * The guide to a set of tiles and the memory drill after it. The guide keeps the set's
 * id, which the ticks from when both were one stop are kept under.
 */
function tileStops(id: keyof typeof DRILL_SETS, path: string, picture: TileKind): readonly Chapter[] {
  const set = DRILL_SETS[id];
  return [
    { id, name: 'Tiles', topic: id, paths: [path], Page: (props) => <TileGuide set={set} {...props} /> },
    {
      id: `${id}-drill`,
      name: 'Memory drill',
      topic: id,
      paths: [`${path}/drill`],
      drill: <Tile kind={picture} picture />,
      Page: (props) => <MemoryDrill set={set} {...props} />,
    },
  ];
}

/** A drill's picture of a few tiles, a gap at each space. */
const tiles = (notation: string) =>
  notation.split(' ').map((group) => (
    <span className="group" key={group}>
      {parseTiles(group).map((kind, index) => (
        <Tile key={index} kind={kind} picture />
      ))}
    </span>
  ));

/** Where a newcomer starts: on the road before the parts, and in none of them. */
export const WELCOME: Chapter = { id: 'welcome', name: 'Welcome', paths: ['/welcome'], Page: Welcome };

/** The chapters before a level: only what that level needs. */
const CHAPTERS: Record<LevelId, readonly Chapter[]> = {
  baby: [
    { id: 'basics', name: 'Basics', paths: ['/basics'], Page: Basics },
    ...tileStops('characters', '/tiles', '7m'),
    { id: 'playing-baby', name: 'Playing Baby', paths: ['/baby'], Page: BabyTable },
    { id: 'efficiency', name: 'Tile efficiency', paths: ['/efficiency'], Page: Efficiency },
  ],
  junior: [
    ...tileStops('dragons', '/tiles/dragons', '7z'),
    { id: 'playing-junior', name: 'Playing Junior', paths: ['/junior'], Page: JuniorTable },
    { id: 'dora', name: 'Dora', paths: ['/dora'], Page: Dora },
    { id: 'junior-yaku', name: 'Junior yaku', paths: ['/junior/yaku'], Page: JuniorYaku },
  ],
  family: [
    { id: 'playing-family', name: 'Playing Family', paths: ['/family'], Page: FamilyTable },
    { id: 'family-yaku', name: 'Family yaku', paths: ['/family/yaku'], Page: FamilyYaku },
  ],
  riichi: [
    ...tileStops('winds', '/tiles/winds', '1z'),
    { id: 'playing-riichi', name: 'Playing Riichi', paths: ['/riichi'], Page: RiichiTable },
    { id: 'riichi-kan', name: 'Kan', paths: ['/riichi/kan'], Page: RiichiKan },
    { id: 'riichi-yaku', name: 'Riichi yaku', paths: ['/riichi/yaku'], Page: RiichiYaku },
    { id: 'riichi-game', name: 'A whole game', paths: ['/riichi/game'], Page: RiichiGame },
  ],
};

/** Optional chapters after a level: the road does not lead on to them from it. */
const EXTRAS: Partial<Record<LevelId, readonly Chapter[]>> = {
  riichi: [{ id: 'strategy', name: 'Strategy', topic: 'optional', paths: ['/strategy'], Page: Strategy }],
};

/** A stretch of the road, under a heading of its own. */
export interface Part {
  id: string;
  name: string;
  /** What it is for. */
  summary: string;
  chapters: readonly Chapter[];
  /** The level it ends with. A part without one can be left out. */
  level?: LevelConfig;
  extras: readonly Chapter[];
}

/**
 * Working out what a hand pays, which a phone app can do at the table. The first address
 * of "Counting fu" keeps the id its ticks have been kept under.
 */
const SCORING: Part = {
  id: 'scoring',
  name: 'Hand scoring',
  summary: 'Score a hand yourself, without a phone app.',
  chapters: [
    { id: 'scoring-hand', name: 'Scoring a hand', paths: ['/scoring'], Page: ScoringHand },
    { id: 'counting-han', name: 'Counting han', paths: ['/scoring/han'], Page: CountingHan },
    { id: 'fu', name: 'Counting fu', paths: ['/fu', '/fu/hands'], Page: CountingFu },
    { id: 'fu-pieces-drill', name: 'Fu drill', topic: 'pieces', paths: ['/fu/pieces/drill'], drill: tiles('999s'), Page: FuPiecesDrill },
    { id: 'fu-hands-drill', name: 'Fu drill', topic: 'hands', paths: ['/fu/hands/drill'], drill: tiles('234m 55p'), Page: FuHandsDrill },
    { id: 'fu-points', name: 'From fu to points', paths: ['/fu/points'], Page: FuToPoints },
    { id: 'fu-points-drill', name: 'Points drill', paths: ['/fu/points/drill'], drill: <PointStickArt value={5000} />, Page: PointsDrill },
  ],
  extras: [],
};

/** One part for each level: its chapters, playing it, and any extras. Then the optional part. */
export const ROAD: readonly Part[] = [
  ...LEVELS.map((level) => ({
    id: level.id,
    name: level.name,
    summary: level.summary,
    chapters: CHAPTERS[level.id],
    level,
    extras: EXTRAS[level.id] ?? [],
  })),
  SCORING,
];

export const chapterAt = (path: string): Chapter | undefined =>
  [WELCOME, ...ROAD.flatMap(({ chapters, extras }) => [...chapters, ...extras])].find(({ paths }) =>
    paths.includes(path),
  );

/**
 * What follows a chapter: another one of its part, or the level the part ends with.
 * Welcome leads on to the first of the first part.
 * Nothing follows an extra, or the last of a part without a level.
 */
export function stopAfter(chapter: Chapter): Chapter | LevelId | null {
  if (chapter === WELCOME) return ROAD[0]!.chapters[0]!;
  const part = ROAD.find(({ chapters }) => chapters.includes(chapter));
  return part ? (part.chapters[part.chapters.indexOf(chapter) + 1] ?? part.level?.id ?? null) : null;
}

/** What a level is called where it can be opened: it is practice, not a full game. */
export const LEVEL_KIND = 'Hand builder:';

export const stopName = (stop: Chapter | LevelId) =>
  typeof stop === 'string'
    ? `${LEVEL_KIND} ${getLevel(stop).name}`
    : stop.topic
      ? `${stop.name}: ${stop.topic}`
      : stop.name;
