import { GuidePage, Section } from '../components/GuidePage';
import { YakuList } from '../components/YakuList';
import { addedYaku, getLevel, pointsForHan, YAKU_RULES, YAKUMAN_HAN, type YakuId } from '../rules';
import type { PageProps } from './chapters';

const family = getLevel('family');
const ADDED = addedYaku(family);
const ORDINARY = ADDED.filter((id) => !YAKU_RULES[id]!.yakuman);
const YAKUMAN = ADDED.filter((id) => YAKU_RULES[id]!.yakuman);
const POINTS = pointsForHan(YAKUMAN_HAN);

/** What the one-line explanations leave out at a table. */
const NOTES: Partial<Record<YakuId, string>> = {
  ippatsu:
    'That is, before your first discard after Riichi, by Tsumo or Ron. Any call breaks it: Pon, Chii or Kan, by anyone.',
  haitei:
    'Only by Tsumo, and not on a replacement tile. Ron on the last discard is Houtei: also 1 han, open or closed. The app does not score Houtei.',
  iipeiko: 'Both in the same suit.',
  'double-riichi': 'Any Pon, Chii or Kan before it, by anyone, rules it out.',
  honroutou: '1s and 9s are terminals. Here the honours are the dragons.',
  'san-ankou': 'A triplet made with Pon does not count. A closed Kan does.',
  shousangen: 'Its two triplets also score Dragon Triplet, 1 han each.',
  tenhou: 'Not after a Kan.',
  suuankou: 'No Pon. A Ron may only complete the pair.',
  ryuuiisou: 'The green tiles are 2, 3, 4, 6 and 8 of bamboo, and the Green dragon.',
  'chuuren-poutou': 'With no Kan.',
};

export function FamilyYaku({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Family yaku" next={next} onLeave={onLeave}>
      <p>
        Junior’s yaku still count. Family adds {ORDINARY.length} more, and {YAKUMAN.length} yakuman.
      </p>

      <Section title="Yaku">
        <YakuList level={family} ids={ORDINARY} notes={NOTES} open />
      </Section>

      <Section title="Yakuman">
        <p>
          <strong>Yakuman</strong> are rare hands of the highest value, {YAKUMAN_HAN} han:{' '}
          {POINTS.toLocaleString('en')} points from each player, or {(POINTS * 3).toLocaleString('en')} from
          the discarder. Other yaku and dora add nothing to them, and two at once pay no more.
        </p>
        <YakuList level={family} ids={YAKUMAN} notes={NOTES} open />
      </Section>
    </GuidePage>
  );
}
