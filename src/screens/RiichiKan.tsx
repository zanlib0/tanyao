import { CalledGroup } from '../components/CalledGroup';
import { GuidePage, HandRow, Section, Tiles } from '../components/GuidePage';
import { KanDiagram } from '../components/KanDiagram';
import { TileRow } from '../components/TileRow';
import {
  formatTiles,
  getLevel,
  INDICATOR_STACK,
  parseTiles,
  RIICHI_KAN_EXAMPLES,
  ROB_KAN_EXAMPLE,
  usefulKinds,
} from '../rules';
import type { PageProps } from './chapters';

const riichi = getLevel('riichi');
const ROB_WAITS = formatTiles(
  usefulKinds({ concealed: parseTiles(ROB_KAN_EXAMPLE.hand.replaceAll(' ', '')) }, riichi),
);
/** The stacks whose top tiles the four Kans turn up, one each. */
const KAN_STACKS = [1, 2, 3, 4].map((kan) => INDICATOR_STACK + kan);

/** A ready hand after Riichi, and the tile it draws. */
function AfterRiichi({ example }: { example: keyof typeof RIICHI_KAN_EXAMPLES }) {
  const { hand, drawn, waits } = RIICHI_KAN_EXAMPLES[example];
  return (
    <>
      <HandRow notation={hand} />
      <p>
        You wait for <Tiles size="sm" inline notation={waits} />. You draw <Tiles size="sm" inline notation={drawn} />.
      </p>
    </>
  );
}

/** The Kans Riichi adds to the closed one, and what every Kan does to the table. */
export function RiichiKan({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Kan" next={next} onLeave={onLeave}>
      <p>Riichi mahjong adds two kinds of kan to the closed kan: open and added.</p>
      <p>This app has only closed kan.</p>

      <Section title="Making a Kan">
        <KanDiagram />
        <p>
          The sideways tile shows who discarded it: first for left, second for across, last for right.
        </p>
        <p>
          Every kan counts as one triplet. After the replacement tile you may call kan again, or call a win. You cannot call kan straight after a pon or a chii.
        </p>
        <p>
          A hand with a closed kan is considered closed. An open or added kan is not a concealed triplet, and your hand is open, as after pon.
        </p>
      </Section>

      <Section title="Open Kan">
        <p>
          Take anyone's discard when you have the other three in your hand. Like pon, it is a call: ron comes first, then
          pon or kan, then chii. You cannot call it after riichi, or on the last discard.
        </p>
      </Section>

      <Section title="Added Kan">
        <p>
          On your turn, after you draw, add the fourth tile to your own pon. It may be the tile you just drew
          or one you kept.
        </p>
      </Section>

      <Section title="At the dead wall">
        <p>
          Replacement tiles are taken from the end of the wall at the break: the top tile of the first stack, then the one under it, then the second stack, and the last tile before the dora indicator. At most four kans can be called in a hand.
        </p>
        <p>
          Each kan reveals the top tile of another stack: {KAN_STACKS[0]}, then{' '}
          {KAN_STACKS.slice(1, -1).join(', ')} and {KAN_STACKS.at(-1)}. The tile under each is another uradora
          indicator.
        </p>
        <p>The dead wall must always be 14 tiles, so each kan leaves one draw fewer.</p>
      </Section>

      <Section title="When to reveal dora">
        <p>Closed kan: immediately after the call.</p>
        <p>
          Open or added kan: after your discard. If you win on the replacement tile, turn
          it up then.
        </p>
      </Section>

      <Section title="Robbing a Kan">
        <p>
          When a player adds a tile to a pon and it completes your hand, say "ron" before they draw the
          replacement. This is <strong>Robbing a Kan</strong>, a yaku worth 1 han, open or closed.
        </p>
        <p>Another player adds to their pon:</p>
        <CalledGroup {...ROB_KAN_EXAMPLE.group} from="across" added={ROB_KAN_EXAMPLE.added} />
        <p>You wait, with no other yaku:</p>
        <HandRow notation={ROB_KAN_EXAMPLE.hand} />
        <TileRow>
          Waits <Tiles notation={ROB_WAITS} />
        </TileRow>
        <p>
          You can (and should) call ron. If you don't, it counts as a furiten.
        </p>
        <p>The kan is not considered finished, so another dora indicator is not revealed. A closed kan cannot be robbed.</p>
      </Section>

      <Section title="Kan after Riichi">
        <p>
          You cannot call an open kan after calling riichi. A closed kan can only be called with the tile you just drew, and only if the waits are unchanged.
        </p>
        <h3>You may</h3>
        <AfterRiichi example="allowed" />
        <p>Your waits don't change, so you can call kan.</p>
        <h3>You may not</h3>
        <AfterRiichi example="refused" />
        <p>
          It would change your waits to <Tiles size="sm" inline notation={RIICHI_KAN_EXAMPLES.refused.waitsAfter} />, so you cannot kan.
        </p>
      </Section>

      <Section title="Four at most">
        <p>
          Only four kans can be made in one hand, counting all players. After the fourth, nobody may kan and
          play goes on.
        </p>
        <p>There is no kan of any kind when no tiles are left to draw.</p>
      </Section>
    </GuidePage>
  );
}
