import { CalledGroup } from '../components/CalledGroup';
import { GuidePage, HandRow, Section, Tiles } from '../components/GuidePage';
import {
  BETTER_BLOCK_EXAMPLE,
  CALL_ADVICE_EXAMPLES,
  DECLARE_EXAMPLE,
  FOLD_EXAMPLE,
  formatTiles,
  FOUR_SEEN_EXAMPLES,
  getLevel,
  joinsWith,
  LOOSE_TILES,
  PAIR_EXAMPLES,
  parseTiles,
  PUSH_EXAMPLE,
  SHAPE_ORDER,
  SIX_BLOCKS_EXAMPLE,
  THEIR_DISCARDS,
  type TileKind,
  usefulCount,
  usefulKinds,
} from '../rules';
import type { PageProps } from './chapters';

const riichi = getLevel('riichi');
const tiles = (notation: string) => parseTiles(notation.replaceAll(' ', ''));
const DECLARE_WAITS = formatTiles(usefulKinds({ concealed: tiles(DECLARE_EXAMPLE) }, riichi));
const THEIRS = tiles(THEIR_DISCARDS.tiles);
const SAFE_IN_HAND = formatTiles(tiles(FOLD_EXAMPLE).filter((kind) => THEIRS.includes(kind)));

/** What each kind of loose tile is, in the order of `LOOSE_TILES`. */
const LOOSE_NAMES = ['3 to 7', '2 and 8', '1 and 9', 'Honours of no use to you'];

/** Some tiles, an arrow, and what they lead to. */
function Leads({ from, meaning, to }: { from: string; meaning: string; to: string }) {
  return (
    <span className="basics__waits">
      <Tiles notation={from} />
      <span className="dora-pair__next" role="img" aria-label={meaning} />
      <Tiles notation={to} />
    </span>
  );
}

/** A hand after a Pon: what is left, and the called group. */
function AfterPon({ concealed, called, own }: { concealed: string; called: TileKind; own: string }) {
  return (
    <span className="hand-row hand-row--open">
      {concealed.split(' ').map((group) => (
        <Tiles key={group} notation={group} />
      ))}
      <CalledGroup called={called} own={own} from="across" />
    </span>
  );
}

/** A few ideas beyond tile efficiency, for once the rules are known. */
export function Strategy({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Strategy" next={next} onLeave={onLeave}>
      <p>This page is extra: it will be useful to you once you master basic tile efficiency.</p>

      <Section title="Building a hand">
        <h3>The five blocks method</h3>
        <p>
          Four groups and a pair are five <strong>blocks</strong>. A block is a group, a pair, or two tiles
          that can potentially become a group.
        </p>
        <HandRow notation={SIX_BLOCKS_EXAMPLE} />
        <p>An example of a hand with six blocks. Note that the weakest block is the 89: it should be prioritised for discard.</p>
        <p>Use the room to improve a weak block. For example, this gap block can become a sequence when you draw a 5, or a two-sided wait when you draw a 7.</p>
        <Leads from={BETTER_BLOCK_EXAMPLE.before} meaning="becomes" to={BETTER_BLOCK_EXAMPLE.after} />

        <h3>Shapes to keep</h3>
        <p>Best first, with what finishes each.</p>
        <ol className="basics__steps">
          {SHAPE_ORDER.map(({ name, shape, waits, why }) => (
            <li key={name}>
              <span className="strategy-item">
                <span>
                  <strong>{name}.</strong> {why}
                </span>
                <Leads from={shape} meaning="finished by" to={waits} />
              </span>
            </li>
          ))}
        </ol>

        <h3>Loose tiles to keep</h3>
        <p>
          A <strong>loose tile</strong> is in no block. Best first, with the tiles it makes a pair or part of a sequence with:
        </p>
        <ol className="basics__steps">
          {LOOSE_TILES.map((kind, at) => (
            <li key={kind}>
              <span className="strategy-item">
                <strong>{LOOSE_NAMES[at]}</strong>
                <Leads from={kind} meaning="joined by" to={formatTiles(joinsWith(kind, riichi))} />
              </span>
            </li>
          ))}
        </ol>
        <p>
          West is of no use when it is neither your seat wind nor the prevalent wind. Dragons and your own winds
          can still make a yaku.
        </p>

        <h3>Pairs</h3>
        <p>Two pairs are usually better than one or three. Each hand differs from the next by one tile.</p>
        {PAIR_EXAMPLES.map(({ pairs, hand }) => (
          <div className="strategy-item" key={pairs}>
            <span>
              {pairs} {pairs === 'One' ? 'pair' : 'pairs'}: {usefulCount({ concealed: tiles(hand) }, riichi)}{' '}
              useful tiles
            </span>
            <HandRow notation={hand} />
          </div>
        ))}
        <p>Starting from four pairs and no other interesting blocks you should consider Seven Pairs.</p>
      </Section>

      <Section title="Riichi">
        <p>Ready and closed? Usually declare it: it is a yaku, and a win counts uradora too.</p>
        <p>Your hand is then locked.</p>
        <HandRow notation={DECLARE_EXAMPLE} />
        <p className="basics__waits">
          Waits <Tiles notation={DECLARE_WAITS} />
        </p>
        <p>
          Calling riichi will typically make other players at the table play more defensively. If your hand already has a yaku, and you only need a small amount of points to win (usually during all last) you might consider keeping quiet about having a closed ready hand. This tactic is called silent tenpai, or <strong>damaten</strong>.
        </p>
      </Section>

      <Section title="Calling">
        <p>Call when it makes your hand fast or valuable, not when it stays slow and cheap.</p>
        <p>Know your yaku first: with a closed hand you always have riichi, with an open one you need something more.</p>
        <h3>Call</h3>
        <AfterPon {...CALL_ADVICE_EXAMPLES.fast} />
        <p>After this pon you are ready, with a yaku.</p>
        <h3>Do not call</h3>
        <AfterPon {...CALL_ADVICE_EXAMPLES.slow} />
        <p>This one is still far from ready, for only 1 han.</p>
      </Section>

      <Section title="Defence">
        <p>
          After a player declares riichi, a tile is <strong>safe</strong> from them if they cannot ron it.
          Others still may.
        </p>
        <h3>Their discards</h3>
        <p>Furiten makes every tile among their own discards safe from them.</p>
        <span className="basics__discards">
          <Tiles notation={THEIR_DISCARDS.tiles} sideways={THEIR_DISCARDS.riichi} />
        </span>
        <p>So is any tile they let pass after their riichi.</p>

        <h3>Three apart: suji</h3>
        <p>
          A two-sided shape waits on two numbers three apart: 23 waits on 1 and 4. So their 4 makes 1 and 7 of
          that suit safer. This is <strong>suji</strong>.
        </p>
        <p>Note that suji does not guarantee safety, but many experienced players will try to go for most likely waits, meaning two-sided ones.</p>

        <h3>All four seen</h3>
        <p>
          Count your hand, the discards, called groups and dora indicators. If all four 3s of a suit are
          there, nobody holds one, so no sequence with a 3 can be waiting on 1 or 2. Four 7s do the same for 8
          and 9.
        </p>
        <ul>
          {FOUR_SEEN_EXAMPLES.map(({ seen, safer }) => (
            <li key={seen}>
              <Leads from={formatTiles([seen, seen, seen, seen])} meaning="makes safer" to={safer} />
            </li>
          ))}
        </ul>
        <p>Note that, like with suji, this does not guarantee safety: an opponent might still be waiting for a pair or a single tile.</p>
      </Section>

      <Section title="Push or fold">
        <p>
          <strong>Push</strong>, meaning play to win, when your hand is fast or valuable. Otherwise{' '}
          <strong>fold</strong>: give up this hand and discard your safest tiles.
        </p>
        <h3>Push</h3>
        <HandRow notation={PUSH_EXAMPLE} />
        <p>Ready, with a dragon triplet.</p>
        <h3>Fold</h3>
        <HandRow notation={FOLD_EXAMPLE} />
        <p>Far from ready. These of yours are among the discards above, so safe:</p>
        <p className="basics__waits">
          <Tiles notation={SAFE_IN_HAND} />
        </p>
      </Section>
    </GuidePage>
  );
}
