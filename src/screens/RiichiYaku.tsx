import { GuidePage, HandRow, Section, Tiles } from '../components/GuidePage';
import { YakuList } from '../components/YakuList';
import {
  addedYaku,
  basePoints,
  EFFICIENCY_EXAMPLES,
  formatTiles,
  getLevel,
  parseTiles,
  paymentFor,
  PINFU_EXAMPLE,
  ronPaymentFor,
  shapeHelp,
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
const BASE = basePoints(0, 0, 1).points;
const TSUMO = paymentFor(BASE, 'south');
const points = (paid: number) => paid.toLocaleString('en');

/** What the one-line explanations leave out at a table. */
const NOTES: Partial<Record<YakuId, string>> = {
  'yakuhai-seat-wind': 'This one is South’s. For East, an East triplet is both winds: 2 han.',
  'yakuhai-round-wind': 'This one is for an East round.',
  sankantsu: 'Each Kan counts as one of your four groups.',
  chiihou: 'By Tsumo only. Any Pon, Chii or Kan before it, by anyone, rules it out.',
  'kokushi-musou': 'By Tsumo or Ron, on any of its tiles.',
  shousuushii: 'With a fourth group of any kind.',
  daisuushii: 'With any pair. Replaces Four Little Winds.',
  tsuuiisou: 'Winds and dragons. Seven Pairs of them counts too.',
  suukantsu: 'And a pair. A hand has no fifth Kan.',
};

export function RiichiYaku({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Riichi yaku" next={next} onLeave={onLeave}>
      <p>
        Family’s yaku still count. Riichi adds {ORDINARY.length} more, and {YAKUMAN.length} yakuman.
      </p>

      <Section title="Yaku">
        <YakuList level={riichi} ids={ORDINARY} notes={NOTES} open />
      </Section>

      <Section title="Pinfu in full">
        <p>Pinfu needs all of these:</p>
        <ul className="basics__costs">
          <li>A closed hand</li>
          <li>Four sequences: no triplet and no Kan</li>
          <li>A pair that is not a dragon, your seat wind or the round wind. Another wind is fine.</li>
          <li>A last tile that finishes a sequence from a two-sided shape</li>
        </ul>
        <HandRow notation={PINFU_EXAMPLE} />
        <p className="basics__waits">
          Pinfu on either <Tiles notation={PINFU_WAITS} />
        </p>
        <p>Waiting on a gap, an edge or the pair is not Pinfu:</p>
        <ul className="basics__calls">
          {EFFICIENCY_EXAMPLES.slice(1).map(({ name, shape }) => (
            <li key={name}>
              <Tiles notation={shape} />
              <span>
                {name}: only <Tiles notation={formatTiles(shapeHelp(riichi, shape).useful)} />
              </span>
            </li>
          ))}
        </ul>
        <p>Tsumo or Ron both count.</p>
      </Section>

      <Section title="Yakuman">
        <p>
          In Riichi a yakuman has no han. It pays {points(ronPaymentFor(BASE, 'south').total)} points, or{' '}
          {points(ronPaymentFor(BASE, 'east').total)} to East. By Ron the discarder pays it all.
        </p>
        <p>
          By Tsumo the other three share it: East pays {points(TSUMO.fromEast!)} and the others{' '}
          {points(TSUMO.each)}, or each pays {points(paymentFor(BASE, 'east').each)} when you are East.
        </p>
        <p>Yaku and dora still add nothing. Two yakuman in one hand pay double.</p>
        <YakuList level={riichi} ids={YAKUMAN} notes={NOTES} open />
      </Section>

      <Section title="A third winning shape">
        <p>
          Besides four groups and a pair, and Seven Pairs, <strong>Thirteen Orphans</strong> wins: one of each
          1, 9, wind and dragon, and a second of any one of them.
        </p>
        <HandRow notation={THIRTEEN_ORPHANS_EXAMPLE} />
      </Section>
    </GuidePage>
  );
}
