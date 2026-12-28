import { CalledGroup } from '../components/CalledGroup';
import { GuidePage, HandRow, Section, Tiles } from '../components/GuidePage';
import { KanDiagram } from '../components/KanDiagram';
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
  const { hand, drawn } = RIICHI_KAN_EXAMPLES[example];
  return (
    <>
      <HandRow notation={hand} />
      <p className="basics__waits">
        You draw <Tiles notation={drawn} />
      </p>
    </>
  );
}

/** The Kans Riichi adds to the closed one, and what every Kan does to the table. */
export function RiichiKan({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Kan" next={next} onLeave={onLeave}>
      <p>Riichi adds two kinds of Kan to the closed Kan: open and added.</p>
      <p>The app has only closed Kan.</p>

      <Section title="Making a Kan">
        <KanDiagram />
        <p>
          The sideways tile shows who discarded it: first for left, second for across, last for right. An
          added tile lies just beyond it.
        </p>
        <p>
          Every Kan counts as one triplet. After the replacement tile you may also win or Kan again. No Kan
          straight after Pon or Chii.
        </p>
        <p>
          A closed Kan leaves your hand closed. An open or added Kan is not a concealed triplet, and your hand
          is open, as after Pon.
        </p>
      </Section>

      <Section title="Open Kan">
        <p>
          Take anyone’s discard when you hold the other three. Like Pon, it is a call: Ron comes first, then
          Pon or Kan, then Chii. You cannot call it after Riichi, or on the last discard.
        </p>
      </Section>

      <Section title="Added Kan">
        <p>
          On your turn, after you draw, add the fourth tile to your own Pon. It may be the tile you just drew
          or one you kept, but never a discard.
        </p>
      </Section>

      <Section title="At the dead wall">
        <p>
          Replacement tiles come from the end at the break: the top tile of stack 1, then the one under it,
          then stack 2 the same way.
        </p>
        <p>
          Each Kan turns up the top tile of the next stack: {KAN_STACKS[0]}, then{' '}
          {KAN_STACKS.slice(1, -1).join(', ')} and {KAN_STACKS.at(-1)}. The tile under each is another uradora
          indicator.
        </p>
        <p>The dead wall stays at 14 tiles, so each Kan leaves one draw fewer.</p>
        <h3>When to turn it up</h3>
        <p>Closed Kan: at once.</p>
        <p>
          Open or added Kan: after your discard. If you win on the replacement tile, or Kan again first, turn
          it up then.
        </p>
      </Section>

      <Section title="Robbing a Kan">
        <p>
          When a player adds a tile to a Pon and it completes your hand, say “Ron” before they draw the
          replacement. This is <strong>Robbing a Kan</strong>, a yaku worth 1 han, open or closed.
        </p>
        <p>Another player adds to their Pon:</p>
        <CalledGroup {...ROB_KAN_EXAMPLE.group} from="across" added={ROB_KAN_EXAMPLE.added} />
        <p>You wait, with no other yaku:</p>
        <HandRow notation={ROB_KAN_EXAMPLE.hand} />
        <p className="basics__waits">
          Waits <Tiles notation={ROB_WAITS} />
        </p>
        <p>
          It is a Ron: they pay it all, and furiten rules it out. If you let it go, you are furiten as if you
          had passed up a discard.
        </p>
        <p>Their Kan is not made, so it turns up no indicator. A closed Kan cannot be robbed.</p>
        <p>The app does not score it.</p>
      </Section>

      <Section title="After Riichi">
        <p>
          No open or added Kan. A closed Kan only with the tile you just drew, and only if your waits stay the
          same.
        </p>
        <h3>You may</h3>
        <AfterRiichi example="allowed" />
        <h3>You may not</h3>
        <AfterRiichi example="refused" />
        <p>It would change your waits.</p>
      </Section>

      <Section title="Four at most">
        <p>
          Only four Kans can be made in one hand, counting all players. After the fourth, nobody may Kan and
          play goes on.
        </p>
        <p>There is no Kan of any kind when no tiles are left to draw.</p>
      </Section>
    </GuidePage>
  );
}
