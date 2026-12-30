import { GuidePage, HandRow, Section, Tiles } from '../components/GuidePage';
import { YakuList } from '../components/YakuList';
import {
  addedYaku,
  basePoints,
  formatTiles,
  getLevel,
  parseTiles,
  PINFU_EXAMPLE,
  THIRTEEN_ORPHANS_EXAMPLE,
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
const TWO = basePoints(0, 0, 2).points;
const points = (share: number) => share.toLocaleString('en');

/** What the one-line explanations leave out at a table. */
const NOTES: Partial<Record<YakuId, string>> = {
  'yakuhai-seat-wind': 'This one is South’s. For East, an East triplet is both winds: 2 han.',
  'yakuhai-round-wind': 'This one is for an East round.',
  sankantsu: 'Each Kan counts as one of your four groups.',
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
        <p>Pinfu is a common yaku defined as a closed hand that has no base fu points from it's composition. This is described in detail on the <a href="/scoring">scoring a hand</a> page, however if you don't want to learn hand scoring just yet, you can memorise the conditions. To score a pinfu, a hand needs the following:</p>
        <ul className="basics__costs">
          <li>A <strong>closed hand,</strong></li>
          <li><strong>All sequences</strong>. No triplets or Kans,</li>
          <li>A <strong>worthless pair</strong>. Valued pairs are dragons, seat wind, and prevalent wind - other pairs are worthless,</li>
          <li>A <strong>two-sided wait</strong> - the last tile finishes a sequence from a two-sided shape.</li>
        </ul>
        <HandRow notation={PINFU_EXAMPLE} />
        <p className="basics__waits">
          Pinfu on either <Tiles notation={PINFU_WAITS} />
        </p>
        <p>Waiting on a gap, an edge or the pair is not Pinfu.</p>
        <p>Tsumo or Ron both count.</p>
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
