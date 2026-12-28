import { GuidePage, HandRow, Section, Tiles } from '../components/GuidePage';
import {
  CLOSED_KAN_EXAMPLE,
  formatTiles,
  FURITEN_EXAMPLE,
  getLevel,
  parseTiles,
  usefulKinds,
} from '../rules';
import type { PageProps } from './chapters';

const family = getLevel('family');
const WAITS = formatTiles(
  usefulKinds({ concealed: parseTiles(FURITEN_EXAMPLE.hand.replaceAll(' ', '')) }, family),
);

/** What a table playing Junior changes to play Family. */
export function FamilyTable({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Playing Family" next={next} onLeave={onLeave}>
      <p>Family is Junior with furiten, the closed Kan and more yaku.</p>
      <p>In the app, three opponents discard too, so you can Ron. They do nothing else.</p>

      <Section title="Furiten">
        <p>
          The tiles that would complete your ready hand are its <strong>waits</strong>. When you are{' '}
          <strong>furiten</strong>, you cannot Ron on any of them.
        </p>
        <h3>You discarded a wait</h3>
        <HandRow notation={FURITEN_EXAMPLE.hand} />
        <p className="basics__waits">
          Waits <Tiles notation={WAITS} />
        </p>
        <p className="basics__waits">
          Your discards <Tiles notation={FURITEN_EXAMPLE.discards} />
        </p>
        <p className="basics__waits">
          Another player discards <Tiles notation={FURITEN_EXAMPLE.thrown} />
        </p>
        <p>No Ron: one of your waits is in your discards, though it is not the one discarded now.</p>
        <p>
          This lasts until you change your hand so that no wait is among your discards. A discard that
          someone took from you still counts.
        </p>
        <h3>You passed one up</h3>
        <p>
          Someone discards a wait and you do not take it: no Ron until your next turn. This is so even if you
          had no yaku for it.
        </p>
        <h3>You passed one up after Riichi</h3>
        <p>No Ron for the rest of the hand.</p>
        <p>Furiten never stops a Tsumo.</p>
      </Section>

      <Section title="Closed Kan">
        <p>
          On your turn, after you draw, you may say “Kan” if you hold four of a tile. None of the four has to
          be the tile you just drew.
        </p>
        <HandRow notation={CLOSED_KAN_EXAMPLE.before} />
        <p>Set the four to the right of your hand, the two middle ones face down.</p>
        <HandRow notation={CLOSED_KAN_EXAMPLE.before} kans />
        <p className="basics__waits">
          Then draw a replacement tile <Tiles notation={CLOSED_KAN_EXAMPLE.replacement} />
        </p>
        <p>Carry on your turn: win, Kan again or discard.</p>
        <p>
          A Kan counts as one triplet. Your hand stays <strong>closed</strong>, so you can still declare
          Riichi.
        </p>
        <p>No Kan when no tiles are left to draw, or straight after Pon or Chii.</p>
        <p>
          After Riichi, you may Kan only with the tile you just drew, and only if your waits stay the same.
        </p>
      </Section>

      <Section title="At a table">
        <p>
          In the app you may still take a discard after seeing your next draw. At a table you must say “Ron”
          before the next player draws.
        </p>
      </Section>
    </GuidePage>
  );
}
