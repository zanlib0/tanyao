import { GuidePage, Section } from '../components/GuidePage';
import { LimitsTable } from '../components/LimitsTable';
import { LIMIT_HAN } from '../rules';
import type { PageProps } from './chapters';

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
          <strong>R</strong>iichi, Double Riichi, Ippatsu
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
        <LimitsTable />
      </Section>
    </GuidePage>
  );
}
