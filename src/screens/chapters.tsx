/** The road from the first tile to full riichi, as data. A new chapter is a new entry. */
import type { ComponentType, ReactNode } from 'react';
import { DRILL_SETS, getLevel, LEVELS, type LevelId, type TileKind } from '../rules';
import { Tile } from '../tiles/Tile';
import { BabyTable } from './BabyTable';
import { Basics } from './Basics';
import { Dora } from './Dora';
import { MemoryDrill, TileGuide } from './Drill';
import { Efficiency } from './Efficiency';
import { FamilyTable } from './FamilyTable';
import { FamilyYaku } from './FamilyYaku';
import { FU_SETS, FuDrill } from './FuDrill';
import { JuniorTable } from './JuniorTable';
import { JuniorYaku } from './JuniorYaku';
import { RiichiGame } from './RiichiGame';
import { RiichiKan } from './RiichiKan';
import { RiichiTable } from './RiichiTable';
import { RiichiYaku } from './RiichiYaku';
import { Strategy } from './Strategy';

/** What a guide page is given by the app. */
export interface PageProps {
  /** The address it is at, for a page with several. */
  path: string;
  onPath: (path: string) => void;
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
    {
      id: 'fu',
      name: 'Fu',
      paths: [FU_SETS[0].path, FU_SETS[1].path, FU_SETS[2].path],
      Page: FuDrill,
    },
    // After Fu, which says what the hands it pays are worth.
    { id: 'riichi-game', name: 'A whole game', paths: ['/riichi/game'], Page: RiichiGame },
  ],
};

/** Optional chapters after a level: the road does not lead on to them from it. */
const EXTRAS: Partial<Record<LevelId, readonly Chapter[]>> = {
  riichi: [{ id: 'strategy', name: 'Strategy', topic: 'optional', paths: ['/strategy'], Page: Strategy }],
};

/** One part for each level: its chapters, playing it, and any extras. */
export const ROAD = LEVELS.map((level) => ({
  level,
  chapters: CHAPTERS[level.id],
  extras: EXTRAS[level.id] ?? [],
}));

export const chapterAt = (path: string): Chapter | undefined =>
  ROAD.flatMap(({ chapters, extras }) => [...chapters, ...extras]).find(({ paths }) => paths.includes(path));

/** What follows a chapter: another one, or the level its part ends with. Nothing follows an extra. */
export function stopAfter(chapter: Chapter): Chapter | LevelId | null {
  const part = ROAD.find(({ chapters }) => chapters.includes(chapter));
  return part ? (part.chapters[part.chapters.indexOf(chapter) + 1] ?? part.level.id) : null;
}

/** What a level is called where it can be opened: it is practice, not a full game. */
export const LEVEL_KIND = 'Hand builder:';

export const stopName = (stop: Chapter | LevelId) =>
  typeof stop === 'string'
    ? `${LEVEL_KIND} ${getLevel(stop).name}`
    : stop.topic
      ? `${stop.name}: ${stop.topic}`
      : stop.name;
