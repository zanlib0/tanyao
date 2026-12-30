import { GuidePage, Section } from '../components/GuidePage';
import { YakuList } from '../components/YakuList';
import {
  addedYaku,
  getLevel,
  TIMING_YAKU,
  shareForHan,
  YAKU_RULES,
  YAKUMAN_HAN,
  type YakuId,
} from '../rules';
import type { PageProps } from './chapters';

const family = getLevel('family');
const ADDED = addedYaku(family);
const TIMING = ADDED.filter((id) => TIMING_YAKU.includes(id));
const BUILT = ADDED.filter((id) => !TIMING.includes(id));
const ORDINARY = BUILT.filter((id) => !YAKU_RULES[id]!.yakuman);
const YAKUMAN = BUILT.filter((id) => YAKU_RULES[id]!.yakuman);

/** Played at a table, but not scored by the app, so it is not among the rules' yaku. */
const UNDER_THE_RIVER = (
  <li>
    <h3>
      Under the River <span>1 han</span>
    </h3>
    <p className="basics__open">Same when open</p>
    <p>Win by ron on the last discard.</p>
  </li>
);

/** What the one-line explanations leave out at a table. */
const NOTES: Partial<Record<YakuId, string>> = {
  ippatsu:
    'That is, before your first discard after riichi, by tsumo or ron. Any call breaks it: pon, chii or kan, by anyone.',
  iipeiko: 'Both in the same suit.',
  'double-riichi': 'Any pon, chii or kan before it, by anyone, rules it out.',
  honroutou: '1s and 9s are terminals. Here the honours are the dragons.',
  'san-ankou': 'A triplet made with pon does not count. A closed kan does.',
  shousangen: 'Its two triplets also score Dragon Triplet, 1 han each.',
  tenhou: 'Not after a kan.',
  chiihou:
    'By tsumo only. Any pon, chii or kan before it, by anyone, rules it out.',
  suuankou: 'No pon. A ron may only complete the pair.',
  ryuuiisou: 'The green tiles are 2, 3, 4, 6 and 8 of bamboo, and the Green dragon.',
  'chuuren-poutou': 'With no kan.',
};

export function FamilyYaku({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Family yaku" next={next} onLeave={onLeave}>
      <p>
        Family mahjong adds a further {ORDINARY.length} yaku on top of the list in Junior, plus {YAKUMAN.length} yakuman and the timing yaku.
      </p>

      <Section title="Yaku">
        <YakuList level={family} ids={ORDINARY} notes={NOTES} open />
      </Section>

      <Section title="Yakuman">
        <p>
          <strong>Yakuman</strong> are very rare hands of the maximum possible point value, {YAKUMAN_HAN} han: a share of{' '}
          {shareForHan(YAKUMAN_HAN).toLocaleString('en')}. Dora or other yaku don't add anything to them.
        </p>
        <YakuList level={family} ids={YAKUMAN} notes={NOTES} open />
      </Section>

      <Section title="Timing yaku">
        <p>These depend on when you win, so any winning hand will do. The two Blessings are yakuman.</p>
        <YakuList level={family} ids={TIMING} notes={NOTES} after={{ haitei: UNDER_THE_RIVER }} hands={false} open />
      </Section>
    </GuidePage>
  );
}
