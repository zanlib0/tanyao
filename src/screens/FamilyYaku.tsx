import { GuidePage, Section } from '../components/GuidePage';
import { YakuList } from '../components/YakuList';
import {
  addedYaku,
  getLevel,
  LUCK_YAKU,
  shareForHan,
  YAKU_RULES,
  YAKUMAN_HAN,
  type YakuId,
} from '../rules';
import type { PageProps } from './chapters';

const family = getLevel('family');
const ADDED = addedYaku(family);
const LUCK = ADDED.filter((id) => LUCK_YAKU.includes(id));
const BUILT = ADDED.filter((id) => !LUCK.includes(id));
const ORDINARY = BUILT.filter((id) => !YAKU_RULES[id]!.yakuman);
const YAKUMAN = BUILT.filter((id) => YAKU_RULES[id]!.yakuman);

/** Played at a table, but not scored by the app, so it is not among the rules' yaku. */
const UNDER_THE_RIVER = (
  <li>
    <h3>
      Under the River <span>1 han</span>
    </h3>
    <p className="basics__open">Same when open</p>
    <p>Win by Ron on the last discard. The app does not score it.</p>
  </li>
);

/** What the one-line explanations leave out at a table. */
const NOTES: Partial<Record<YakuId, string>> = {
  ippatsu:
    'That is, before your first discard after Riichi, by Tsumo or Ron. Any call breaks it: Pon, Chii or Kan, by anyone.',
  haitei: 'Only by Tsumo, and not on a replacement tile.',
  iipeiko: 'Both in the same suit.',
  'double-riichi': 'Any Pon, Chii or Kan before it, by anyone, rules it out.',
  honroutou: '1s and 9s are terminals. Here the honours are the dragons.',
  'san-ankou': 'A triplet made with Pon does not count. A closed Kan does.',
  shousangen: 'Its two triplets also score Dragon Triplet, 1 han each.',
  tenhou: 'Not after a Kan.',
  chiihou:
    'By Tsumo only. Any Pon, Chii or Kan before it, by anyone, rules it out. In the app you are always the dealer here, so it cannot come up.',
  suuankou: 'No Pon. A Ron may only complete the pair.',
  ryuuiisou: 'The green tiles are 2, 3, 4, 6 and 8 of bamboo, and the Green dragon.',
  'chuuren-poutou': 'With no Kan.',
};

export function FamilyYaku({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Family yaku" next={next} onLeave={onLeave}>
      <p>
        Junior’s yaku still count. Family adds {ORDINARY.length} more, {YAKUMAN.length} yakuman and the luck
        yaku.
      </p>

      <Section title="Yaku">
        <YakuList level={family} ids={ORDINARY} notes={NOTES} open />
      </Section>

      <Section title="Yakuman">
        <p>
          <strong>Yakuman</strong> are rare hands of the highest value, {YAKUMAN_HAN} han: a share of{' '}
          {shareForHan(YAKUMAN_HAN).toLocaleString('en')}. Other yaku and dora add nothing to them, and two at once
          are still one share of that size.
        </p>
        <YakuList level={family} ids={YAKUMAN} notes={NOTES} open />
      </Section>

      <Section title="Luck yaku">
        <p>These depend on when you win, so any winning hand will do. The two Blessings are yakuman.</p>
        <YakuList level={family} ids={LUCK} notes={NOTES} after={{ haitei: UNDER_THE_RIVER }} hands={false} open />
      </Section>
    </GuidePage>
  );
}
