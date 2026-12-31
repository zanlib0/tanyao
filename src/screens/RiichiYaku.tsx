import { Link } from 'wouter';
import { GuidePage, HandRow, Section, Tiles } from '../components/GuidePage';
import { TileRow } from '../components/TileRow';
import { YakuList } from '../components/YakuList';
import {
  addedYaku,
  basePoints,
  formatTiles,
  getLevel,
  parseTiles,
  PINFU_EXAMPLE,
  usefulKinds,
  YAKU_RULES,
  type YakuId,
} from '../rules';
import type { PageProps } from './chapters';

const riichi = getLevel('riichi');
const ADDED = addedYaku(riichi);
const ORDINARY = ADDED.filter((id) => !YAKU_RULES[id]!.yakuman);
const YAKUMAN = ADDED.filter((id) => YAKU_RULES[id]!.yakuman);
const PINFU_WAITS = formatTiles(
  usefulKinds({ concealed: parseTiles(PINFU_EXAMPLE.replaceAll(' ', '')) }, riichi),
);

/** One yakuman, which fu and han play no part in. */
const SHARE = basePoints(0, 0, 1).points;
const points = (share: number) => share.toLocaleString('en');

/** What the one-line explanations leave out at a table. */
const NOTES: Partial<Record<YakuId, string>> = {
  'yakuhai-seat-wind': "This one is South's. For East, an East triplet is both winds: 2 han.",
  'yakuhai-round-wind': 'This one is for an East round.',
  sankantsu: 'Each kan counts as one of your four groups.',
  'kokushi-musou': 'Thirteen Orphans is the second (next to Seven Pairs) yaku that does not have to follow the four-groups-one-pair rule of hand composition. Though very rare, it is widely considered the most iconic mahjong hand, akin to a royal flush in poker.',
  shousuushii: 'With a fourth group of any kind.',
  daisuushii: 'With any pair. Replaces Four Little Winds.',
  tsuuiisou: 'Winds and dragons. Seven Pairs of them counts too.',
};

export function RiichiYaku({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Riichi yaku" next={next} onLeave={onLeave}>
      <p>
        Riichi adds {ORDINARY.length} more to family mahjong yaku, and {YAKUMAN.length} more yakuman.
      </p>

      <Section title="Yaku">
        <YakuList level={riichi} ids={ORDINARY} notes={NOTES} open />
      </Section>

      <Section title="Pinfu in detail">
        <p>Pinfu is a common yaku defined as a closed hand that has no extra fu points from its composition. This is described in detail on the <Link href="/fu">Counting fu</Link> page, however if you don't want to learn hand scoring just yet, you can memorise the conditions. To score a Pinfu, a hand needs the following:</p>
        <ul>
          <li>A <strong>closed hand</strong>.</li>
          <li><strong>All sequences</strong>. No triplets or kans.</li>
          <li>A <strong>worthless pair</strong>. Valued pairs are dragons, seat wind, and prevalent wind. Other pairs are worthless.</li>
          <li>A <strong>two-sided wait</strong>: the last tile finishes a sequence from a two-sided shape.</li>
        </ul>
        <HandRow notation={PINFU_EXAMPLE} />
        <TileRow>
          Pinfu on either <Tiles notation={PINFU_WAITS} />
        </TileRow>
        <p>Waiting on a gap, an edge or the pair is not Pinfu.</p>
        <p>Tsumo or ron both count.</p>
      </Section>

      <Section title="Yakuman">
        <p>
          In Riichi a yakuman has no han. It is a share of {points(SHARE)}. Other yaku or dora don't increase its value, but a hand can have multiple yakuman, in which case the points share grows with each, though this is extraordinarily rare.
        </p>
        <YakuList level={riichi} ids={YAKUMAN} notes={NOTES} open />
      </Section>
    </GuidePage>
  );
}
