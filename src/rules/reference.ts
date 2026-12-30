/** What the reference panel says about each yaku. A level shows the ones on its list. */
import { usefulKinds } from './distance';
import type { LevelConfig } from './levels';
import { parseTiles } from './notation';
import { COPIES_PER_KIND, type TileKind } from './tiles';
import type { YakuId } from './yaku';

export interface YakuReference {
  readonly explanation: string;
  /** Instead, on a level without winds. */
  readonly noWinds?: string;
  /** A winning hand that has the yaku, in tile notation, split into its groups. */
  readonly example: string;
  /** The same for a level of three melds, where the yaku is on such a level. */
  readonly short?: string;
}

export const YAKU_REFERENCE: Readonly<Partial<Record<YakuId, YakuReference>>> = {
  'menzen-tsumo': {
    explanation: 'Draw the winning tile yourself.',
    example: '123m 456m 789p 555s 44m',
    short: '123m 789p 555s 44m',
  },
  riichi: {
    explanation: 'Declare when one tile from winning.',
    example: '123m 345p 678p 789s 99m',
    short: '123m 345p 789s 99m',
  },
  tanyao: {
    explanation: 'Consists only of number tiles between 2 and 8.',
    example: '234m 345m 567p 678s 44s',
    short: '234m 567p 678s 44s',
  },
  'yakuhai-dragon': {
    explanation: 'A valued triplet of dragons. Each one counts.',
    example: '123m 456p 789s 777z 22p',
  },
  chanta: {
    explanation: 'A 1, 9 or honour in every group and the pair, with a sequence.',
    noWinds: 'A 1, 9 or dragon in every group and the pair, with a sequence.',
    example: '123s 789p 111m 789s 77z',
  },
  'sanshoku-doujun': {
    explanation: 'The same sequence in all three suits.',
    example: '789p 789s 789m 234p 55s',
  },
  ittsu: {
    explanation: '1 to 9 in one suit.',
    example: '123s 456s 789s 555m 22p',
  },
  toitoi: {
    explanation: 'Four triplets.',
    example: '444m 999s 777m 555p 22s',
  },
  chiitoitsu: {
    explanation: 'Seven different pairs.',
    example: '22s 77s 11p 55p 88p 44m 66z',
  },
  honitsu: {
    explanation: 'One suit and honours.',
    noWinds: 'One suit and dragons.',
    example: '123s 567s 999s 777z 66z',
  },
  chinitsu: {
    explanation: 'One suit, no honours.',
    noWinds: 'One suit, no dragons.',
    example: '123s 567s 678s 999s 33s',
  },
  ippatsu: {
    explanation: 'Win within a turn of riichi, with no kan between.',
    example: '123m 456m 789p 555s 44m',
  },
  haitei: {
    explanation: 'Win by tsumo on the last draw.',
    example: '123m 456m 789p 555s 44m',
  },
  rinshan: {
    explanation: 'Win on a kan’s replacement tile.',
    example: '123m 456m 789p 5555s 44m',
  },
  iipeiko: {
    explanation: 'The same sequence twice.',
    example: '223344m 567p 789s 55p',
  },
  'double-riichi': {
    explanation: 'Riichi on your first turn, before any kan. Replaces Riichi.',
    example: '123m 345p 678p 789s 99m',
  },
  honroutou: {
    explanation: 'Only 1s, 9s and honours.',
    noWinds: 'Only 1s, 9s and dragons.',
    example: '11m 99m 11p 99p 11s 55z 77z',
  },
  'sanshoku-doukou': {
    explanation: 'One triplet in all three suits.',
    example: '333m 333p 333s 456m 99p',
  },
  'san-ankou': {
    explanation: 'Three triplets, none completed by ron.',
    example: '111m 444p 777s 234m 99p',
  },
  shousangen: {
    explanation: 'Two dragon triplets and a dragon pair.',
    example: '666z 555z 77z 123m 456p',
  },
  junchan: {
    explanation: 'A 1 or 9 in every group and the pair, with a sequence. Replaces Half Outside Hand.',
    example: '123m 789m 99m 123s 111p',
  },
  ryanpeiko: {
    explanation: 'Pure Double Sequence twice. Replaces it and Seven Pairs.',
    example: '445566m 112233s 66z',
  },
  pinfu: {
    explanation: 'Four sequences, a worthless pair, and a wait open at both ends.',
    example: '234m 567m 345p 678s 22p',
  },
  'yakuhai-seat-wind': {
    explanation: 'A valued triplet of your seat wind.',
    example: '222z 234m 456p 789s 55m',
  },
  'yakuhai-round-wind': {
    explanation: 'A valued triplet of the prevalent wind.',
    example: '111z 234m 456p 789s 55m',
  },
  sankantsu: {
    explanation: 'Three kans.',
    example: '2222m 3333p 4444s 567m 99p',
  },
  tenhou: {
    explanation: 'Win on the first draw as East.',
    noWinds: 'Win on your first draw as dealer.',
    example: '123m 456m 789p 555s 44m',
  },
  suuankou: {
    explanation: 'Four triplets, none completed by ron.',
    example: '444m 999s 333p 777m 22s',
  },
  daisangen: {
    explanation: 'Triplets of all three dragons.',
    example: '555z 666z 777z 123m 99p',
  },
  chinroutou: {
    explanation: 'No tiles other than 1s and 9s.',
    example: '111m 999m 999s 111p 99p',
  },
  ryuuiisou: {
    explanation: 'Only green tiles.',
    example: '222s 234s 666s 888s 66z',
  },
  'chuuren-poutou': {
    explanation: '1112345678999 in one suit, and any other tile of that suit.',
    example: '1112345678999s 5s',
  },
  chiihou: {
    explanation: 'Win on the first draw, not as East.',
    noWinds: 'Win on your first draw, not as dealer.',
    example: '123m 456m 789p 555s 44m',
  },
  'kokushi-musou': {
    explanation: 'One of each 1, 9 and honour, and one twice.',
    example: '19m 19p 19s 1234z 567z 7z',
  },
  shousuushii: {
    explanation: 'Three wind triplets and a wind pair.',
    example: '111z 222z 333z 44z 123m',
  },
  daisuushii: {
    explanation: 'Triplets of all four winds.',
    example: '111z 222z 333z 444z 99p',
  },
  tsuuiisou: {
    explanation: 'Only honours.',
    example: '111z 222z 555z 666z 77z',
  },
  suukantsu: {
    explanation: 'Four kans and a pair.',
    example: '2222m 3333p 4444s 1111z 99p',
  },
};

/** Yaku that depend on when the win comes, not on what is in the hand. Shown apart from the rest. */
export const TIMING_YAKU: readonly YakuId[] = ['haitei', 'tenhou', 'chiihou'];

/** An example as a hand: a group of four identical tiles is a closed Kan. */
export function exampleHand(notation: string): { concealed: TileKind[]; kans: TileKind[] } {
  const groups = notation.split(' ').map(parseTiles);
  const isKan = (group: TileKind[]) => group.length === 4 && new Set(group).size === 1;
  return {
    concealed: groups.filter((group) => !isKan(group)).flat(),
    kans: groups.filter(isKan).map((group) => group[0]!),
  };
}

/** The four winds in turn order, which is also the order dora runs through them. */
export const WIND_EXAMPLE = '1234z';

export const THIRTEEN_ORPHANS_EXAMPLE = '19m 19p 19s 1234z 567z 7z';

/** The dora example that shows the winds wrapping round, for levels that have them. */
export const WIND_DORA_EXAMPLE: readonly [indicator: TileKind, dora: TileKind] = ['4z', '1z'];

/** The example of a yaku that fits the level's hand. */
export function yakuExample(level: LevelConfig, id: YakuId): string {
  const entry = YAKU_REFERENCE[id];
  return (level.melds === 3 ? entry?.short : entry?.example) ?? '';
}

/** The explanation of a yaku in the level's terms. */
export function yakuExplanation(level: LevelConfig, id: YakuId): string {
  const entry = YAKU_REFERENCE[id];
  return (level.seats.length === 1 ? entry?.noWinds : undefined) ?? entry?.explanation ?? '';
}

/** The example of a winning shape for a level, split into its groups. */
export function shapeExample(level: LevelConfig): string {
  return level.melds === 3 ? '345p 666s 789s 99p' : '123m 345p 666s 789s 99p';
}

/** A closed Kan as it is set down: the two middle tiles face down. */
export const KAN_EXAMPLE: TileKind = '7z';

export const SEVEN_PAIRS_EXAMPLE = '33m 88m 22p 66p 44s 99s 77z';

/** Indicators and the dora each one names, to show how the order runs. */
export const DORA_EXAMPLES: readonly (readonly [indicator: TileKind, dora: TileKind])[] = [
  ['3p', '4p'],
  ['9s', '1s'],
  ['7z', '5z'],
];

/** A Baby hand one tile from ready, its loose tile last. */
export const ONE_AWAY_EXAMPLE = '345p 22s 78s 99p 4m';

/** A Baby hand after a draw, and two discards that make it ready, the better first. */
export const DISCARD_CHOICE_EXAMPLE = {
  hand: '345m 678p 99p 467s',
  choices: [
    { discard: '4s', rest: '345m 678p 99p 67s' },
    { discard: '7s', rest: '345m 678p 99p 46s' },
  ],
} as const;

/** Two tiles of a sequence, from the easiest to finish to the hardest. */
export const EFFICIENCY_EXAMPLES: readonly { readonly name: string; readonly shape: string }[] = [
  { name: 'Two-sided shape', shape: '45s' },
  { name: 'Gap shape', shape: '46s' },
  { name: 'Edge shape', shape: '12s' },
];

/** What finishes a shape when the rest of the hand is done, and the most copies there can be to draw. */
export function shapeHelp(level: LevelConfig, shape: string): { useful: TileKind[]; upTo: number } {
  const held = parseTiles(shape);
  // No bamboo, so that nothing here joins on to the examples.
  const rest = parseTiles(level.melds === 3 ? '345m 678p 99p' : '345m 666m 678p 99p');
  const useful = usefulKinds({ concealed: [...rest, ...held] }, level);
  return {
    useful,
    upTo: useful.length * COPIES_PER_KIND - held.filter((kind) => useful.includes(kind)).length,
  };
}
