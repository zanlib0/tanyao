import { Fragment } from 'react';
import { GuidePage, Section } from '../components/GuidePage';
import { capital, LIMIT_HAN, LIMIT_STEPS, withComma, YAKU_RULES, type YakuId } from '../rules';
import type { PageProps } from './chapters';

const yaku = (...ids: YakuId[]) => ids.map((id) => YAKU_RULES[id]!.name);

/** The order to look through a hand in: a word of the mnemonic, what it stands for, and what to look for. */
const SCAN: readonly { word: string; stands: string; look: readonly string[] }[] = [
  { word: 'Really', stands: 'Riichi', look: yaku('riichi', 'double-riichi', 'ippatsu') },
  {
    word: 'Weird',
    stands: 'Win',
    // The app does not score Under the River or Robbing a Kan, so the rules have no names for them.
    look: [`Tsumo (${yaku('menzen-tsumo')[0]})`, ...yaku('haitei'), 'Under the River', ...yaku('rinshan'), 'Robbing a Kan'],
  },
  {
    word: 'Tiles',
    stands: 'Tiles',
    look: yaku(
      'tanyao',
      'yakuhai-dragon',
      'yakuhai-seat-wind',
      'yakuhai-round-wind',
      'shousangen',
      'honitsu',
      'chinitsu',
      'chanta',
      'junchan',
      'honroutou',
    ),
  },
  {
    word: 'Smell',
    stands: 'Shape',
    look: yaku(
      'pinfu',
      'iipeiko',
      'ryanpeiko',
      'sanshoku-doujun',
      'ittsu',
      'toitoi',
      'san-ankou',
      'sanshoku-doukou',
      'sankantsu',
      'chiitoitsu',
    ),
  },
  { word: 'Delicious', stands: 'Dora', look: ['Dora', 'uradora', 'red fives in sets that have them'] },
];

/** How to be sure of the han: an order to look in, a count on the fingers, and the limits. */
export function CountingHan({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Counting han" next={next} onLeave={onLeave}>
      <Section title="Yaku checklist">
        <p>
          A helpful, though stupid, mnemonic to review the most common yaku:
        </p>
        <p>
          <strong>Really Weird Tiles Smell Delicious</strong>
        </p>

        <p>
          <strong>R</strong>iichi,Double Riichi, Ippatsu
        </p>

        <p>
          <strong>W</strong>in: Tsumo (Fully Concealed Hand), Under the Sea, Under the River, After a Kan, Robbing a Kan
        </p>

        <p>
          <strong>T</strong>iles: All Simples, Valued Triplet (dragons, seat/prevalent wind), Half Flush, Full Flush, Half Outside Hand, Fully Outside Hand
        </p>

        <p>
          <strong>S</strong>hape: Pinfu, Pure Double Sequence, Mixed Triple Sequence, Pure Straight, All Triplets
        </p>

        <p>
          <strong>D</strong>ora, uradora, red fives
        </p>

        <p>This is an order to look in, not the full list of yaku.</p>
      </Section>

      <Section title="Han">
        <p>
          Raise a finger for each han. Stop at {LIMIT_HAN}: fu no longer matter, as the share is now fixed. More han
          can only reach a higher limit. The limits are shaped like a diamond.
        </p>
      </Section>

      <Section title="Limits">
        <table className="limits" aria-label="Limits">
          <thead>
            <tr>
              <th scope="col">Han</th>
              <th scope="col">Name</th>
              <th scope="col">Share</th>
            </tr>
          </thead>
          <tbody>
            {LIMIT_STEPS.map(({ limit, share, han }) => (
              <tr key={limit}>
                <th scope="row">
                  <span className="limits__han">
                    {han.map((each, index) => (
                      <Fragment key={each}>
                        {index > 0 && <span className="visually-hidden">, </span>}
                        <span>{each}</span>
                      </Fragment>
                    ))}
                  </span>
                </th>
                <td>{capital(limit)}</td>
                <td>{withComma(share)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>
    </GuidePage>
  );
}
