import { CalledGroup } from '../components/CalledGroup';
import { GuidePage, HandRow, Section, Tiles } from '../components/GuidePage';
import { DeadWall } from '../components/Wall';
import {
  formatTiles,
  getLevel,
  INDICATOR_STACK,
  KAN_KIND_EXAMPLES,
  parseTiles,
  RIICHI_KAN_EXAMPLES,
  ROB_KAN_EXAMPLE,
  usefulKinds,
  type Opponent,
} from '../rules';
import type { PageProps } from './chapters';

const riichi = getLevel('riichi');
const { closed, open, added } = KAN_KIND_EXAMPLES;
const FROM: Readonly<Record<Opponent, string>> = {
  left: 'From left',
  across: 'From across',
  right: 'From right',
};
const OPPONENTS = Object.keys(FROM) as Opponent[];
const ROB_WAITS = formatTiles(
  usefulKinds({ concealed: parseTiles(ROB_KAN_EXAMPLE.hand.replaceAll(' ', '')) }, riichi),
);
/** The stacks whose top tiles the four Kans turn up, one each. */
const KAN_STACKS = [1, 2, 3, 4].map((kan) => INDICATOR_STACK + kan);

/** The open group of each kind, as seen with its source. */
function Calls({ kind }: { kind: 'open' | 'added' }) {
  const { called, own } = KAN_KIND_EXAMPLES[kind];
  return (
    <ul className="basics__calls kan-calls">
      {OPPONENTS.map((from) => (
        <li key={from}>
          <CalledGroup called={called} own={own} from={from} added={kind === 'added' ? added.fourth : undefined} />
          <span>{FROM[from]}</span>
        </li>
      ))}
    </ul>
  );
}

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

      <Section title="Open Kan">
        <p>
          You hold three of a tile and anyone discards the fourth. Say “Kan” and take it. Like Pon, it is a
          call.
        </p>
        <p className="basics__waits">
          You hold <Tiles notation={open.own} />
          <span className="kan-take">
            and take <Tiles notation={open.called} />
          </span>
        </p>
        <p>
          Put all four face up to the right of your hand. The tile you took lies sideways, and its place shows
          who discarded it.
        </p>
        <Calls kind="open" />
        <p>
          It ranks with Pon: Ron comes first, then Pon or Kan, then Chii. You cannot call it after Riichi, or
          on the last discard.
        </p>
      </Section>

      <Section title="Added Kan">
        <p>
          You have a Pon and hold its fourth tile. On your turn, after you draw, say “Kan” and add it. It may
          be the tile you just drew or one you kept.
        </p>
        <p>Lay it sideways just beyond the sideways tile of your Pon.</p>
        <Calls kind="added" />
        <p>
          Only your own Pon grows, and only with your own tile: you cannot take a discard for it. Not straight
          after Pon or Chii.
        </p>
      </Section>

      <Section title="All three">
        <table className="kan-kinds">
          <thead>
            <tr>
              <th scope="col">Kan</th>
              <th scope="col">Your hand</th>
              <th scope="col">New dora</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">
                Closed
                <Tiles notation={closed} kan />
              </th>
              <td>Stays closed</td>
              <td>At once</td>
            </tr>
            <tr>
              <th scope="row">
                Open
                <CalledGroup {...open} from="across" />
              </th>
              <td>Opens it</td>
              <td>After your discard</td>
            </tr>
            <tr>
              <th scope="row">
                Added
                <CalledGroup called={added.called} own={added.own} from="across" added={added.fourth} />
              </th>
              <td>Already open</td>
              <td>After your discard</td>
            </tr>
          </tbody>
        </table>
        <p>
          Every Kan counts as one triplet. After each, draw a replacement tile from the dead wall, then win,
          Kan again or discard.
        </p>
        <p>
          An open or added Kan is not a concealed triplet, and your hand is open, as after Pon.
        </p>
      </Section>

      <Section title="At the dead wall">
        <p>
          Replacement tiles come from the end at the break: the top tile of stack 1, then the one under it,
          then stack 2 the same way.
        </p>
        <p>
          Each Kan also turns up a new dora indicator: the top tile of stack {KAN_STACKS[0]}, then{' '}
          {KAN_STACKS.slice(1, -1).join(', ')} and {KAN_STACKS.at(-1)}. The tile under each is another uradora
          indicator.
        </p>
        <p>After one Kan:</p>
        <DeadWall kans={1} />
        <p>
          The dead wall stays at 14 tiles: the last tile of the wall still to be drawn joins it. So each Kan
          leaves one draw fewer.
        </p>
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
