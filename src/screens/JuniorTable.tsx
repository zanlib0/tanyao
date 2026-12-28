import { GuidePage, HandRow, Section, Tiles } from '../components/GuidePage';
import { COPIES_PER_KIND, DRILL_SETS, getLevel, SEVEN_PAIRS_EXAMPLE, shapeExample } from '../rules';
import type { PageProps } from './chapters';

const junior = getLevel('junior');
const DRAGONS = DRILL_SETS.dragons.tiles;

/** What a table playing Baby changes to play Junior. */
export function JuniorTable({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Playing Junior" next={next} onLeave={onLeave}>
      <p>Junior is Baby with these changes, plus dora and more yaku. Everything else stays the same.</p>

      <Section title="Add the dragons">
        <ul className="basics__dragons">
          {DRAGONS.map(({ kind, meaning }) => (
            <li key={kind}>
              <Tiles notation={kind} />
              <span>{meaning}</span>
            </li>
          ))}
        </ul>
        <p>
          Play with {junior.kinds.length * COPIES_PER_KIND} tiles: the three suits and the dragons, four of
          each.
        </p>
        <p>Dragons make triplets and pairs, never sequences. All Simples has none.</p>
      </Section>

      <Section title="Longer hands">
        <p>Everyone takes {junior.handSize} tiles. A win is four groups and a pair.</p>
        <HandRow notation={shapeExample(junior)} />
      </Section>

      <Section title="Seven pairs">
        <p>Seven different pairs win too. Four of a kind is not two pairs.</p>
        <HandRow notation={SEVEN_PAIRS_EXAMPLE} />
      </Section>
    </GuidePage>
  );
}
