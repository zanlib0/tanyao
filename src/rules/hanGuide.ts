/** Counting han: the four-place scan checklist and a brief worked example hand. */
import { getLevel } from './levels';
import { parseTiles } from './notation';
import { groupTiles, type Win } from './round';
import { openHan, scoreHand, YAKU_RULES } from './scoring';
import { doraFromIndicator, type TileKind, type Wind } from './tiles';
import type { YakuId } from './yaku';

export interface HanScanItem {
  readonly name: string;
  readonly detail?: string;
  /** Han value when closed, or per tile for dora. */
  readonly han: string;
  /** Open-hand note when the yaku is closed only or drops a han when open. */
  readonly openNote?: string;
}

export interface HanScanPlace {
  readonly id: 'won' | 'tiles' | 'shape' | 'dora';
  readonly title: string;
  readonly items: readonly HanScanItem[];
  readonly note?: string;
}

function fromYaku(id: YakuId, overrides: { name?: string; detail?: string } = {}): HanScanItem {
  const rule = YAKU_RULES[id]!;
  const open = openHan(rule);
  const openNote = open === null ? 'closed only' : open < rule.han ? `${open} open` : undefined;
  return {
    name: overrides.name ?? rule.name,
    ...(overrides.detail ? { detail: overrides.detail } : {}),
    han: `${rule.han} han`,
    ...(openNote ? { openNote } : {}),
  };
}

/** Four places to scan a winning hand in order, with han values and open-hand notes. */
export const HAN_SCAN: readonly HanScanPlace[] = [
  {
    id: 'won',
    title: 'How you won',
    items: [
      fromYaku('riichi'),
      fromYaku('double-riichi', { detail: 'replaces Riichi' }),
      fromYaku('ippatsu'),
      fromYaku('menzen-tsumo', { detail: 'tsumo' }),
      {
        name: 'Timing yaku',
        detail: 'Under the Sea or Under the River (last draw or discard)',
        han: `${YAKU_RULES.haitei!.han} han`,
      },
      fromYaku('rinshan'),
      {
        name: 'Robbing a Kan',
        han: '1 han',
      },
    ],
  },
  {
    id: 'tiles',
    title: 'Your tiles',
    items: [
      fromYaku('tanyao'),
      {
        name: 'Valued triplet',
        detail: 'dragons, seat wind or prevalent wind; 2 han if both winds',
        han: `${YAKU_RULES['yakuhai-dragon']!.han} han each`,
      },
      fromYaku('honitsu'),
      fromYaku('chinitsu', { detail: 'replaces Half Flush' }),
      fromYaku('chanta'),
      fromYaku('junchan', { detail: 'replaces Half Outside Hand' }),
    ],
  },
  {
    id: 'shape',
    title: 'Your shape',
    items: [
      fromYaku('pinfu'),
      fromYaku('chiitoitsu'),
      fromYaku('iipeiko'),
      fromYaku('sanshoku-doujun'),
      fromYaku('ittsu'),
      fromYaku('toitoi'),
    ],
  },
  {
    id: 'dora',
    title: 'Dora',
    items: [
      { name: 'Dora', detail: 'tile after the indicator', han: '1 han each' },
      { name: 'Uradora', detail: 'only if you declared riichi', han: '1 han each' },
      { name: 'Red fives', detail: 'when played with red fives', han: '1 han each' },
    ],
    note: 'Count dora last. Dora are not yaku, so your hand still needs at least one yaku to win.',
  },
];

export const HAN_EXAMPLE = {
  /** Thirteen tiles held, waiting on 5 or 8 of bamboo. */
  hand: '234m 567m 345p 67s 88p',
  /** Drawn by the player after riichi, after the first turn. */
  winning: '8s',
  seat: 'south',
  doraIndicator: '2p',
  uraIndicator: '9s',
} as const satisfies {
  hand: string;
  winning: TileKind;
  seat: Wind;
  doraIndicator: TileKind;
  uraIndicator: TileKind;
};

export interface HanScanStep {
  readonly place: HanScanPlace['id'];
  readonly title: string;
  readonly detail: string;
  readonly han: number;
}

/** Worked scan of `HAN_EXAMPLE`, scored with the Riichi rules. */
export function hanExample(): Pick<Win, 'winningTile' | 'groups' | 'score'> & {
  dora: TileKind;
  steps: readonly HanScanStep[];
} {
  const { hand, winning, seat, doraIndicator, uraIndicator } = HAN_EXAMPLE;
  const tiles = [...parseTiles(hand.replaceAll(' ', '')), winning].map((kind, id) => ({ id, kind }));
  const winningTile = tiles.at(-1)!;
  const score = scoreHand(
    { concealed: tiles.map(({ kind }) => kind) },
    winning,
    {
      selfDrawn: true,
      riichi: true,
      ippatsu: false,
      seat,
      doraIndicators: [doraIndicator],
      uraIndicators: [uraIndicator],
    },
    getLevel('riichi'),
  )!;
  const byId = new Map(score.yaku.map((found) => [found.id, found]));
  const riichi = byId.get('riichi')!;
  const tsumo = byId.get('menzen-tsumo')!;
  const simples = byId.get('tanyao')!;
  const pinfu = byId.get('pinfu')!;
  const doraTotal = score.dora + score.uradora;
  return {
    winningTile,
    groups: groupTiles(score.reading, tiles, winningTile).groups,
    score,
    dora: doraFromIndicator(doraIndicator),
    steps: [
      {
        place: 'won',
        title: 'How you won',
        detail: `${riichi.name} (${riichi.han}) and ${tsumo.name} (${tsumo.han})`,
        han: riichi.han + tsumo.han,
      },
      {
        place: 'tiles',
        title: 'Your tiles',
        detail: `${simples.name} (all 2-8)`,
        han: simples.han,
      },
      {
        place: 'shape',
        title: 'Your shape',
        detail: `${pinfu.name} (four sequences, worthless pair, two-sided wait)`,
        han: pinfu.han,
      },
      {
        place: 'dora',
        title: 'Dora',
        detail: 'one 3 of dots, no uradora',
        han: doraTotal,
      },
    ],
  };
}
