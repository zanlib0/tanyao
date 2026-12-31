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
  rankOf,
  SHAPE_ORDER,
  SIX_BLOCKS_EXAMPLE,
  SUJI_LINES,
  SUJI_TRAP_EXAMPLE,
  THEIR_DISCARDS,
  TWO_PAIRS_SHAPE,
  type TileKind,
  usefulCount,
  usefulKinds,
} from '../rules';
import type { PageProps } from './chapters';

const riichi = getLevel('riichi');
const tiles = (notation: string) => parseTiles(notation.replaceAll(' ', ''));
const DECLARE_WAITS = usefulKinds({ concealed: tiles(DECLARE_EXAMPLE) }, riichi);
const PUSH_WAITS = usefulKinds({ concealed: tiles(PUSH_EXAMPLE) }, riichi);
const THEIRS = tiles(THEIR_DISCARDS.tiles);
const SAFE_IN_HAND = tiles(FOLD_EXAMPLE).filter((kind) => THEIRS.includes(kind));

/** What each kind of loose tile is, in the order of `LOOSE_TILES`. */
const LOOSE_NAMES = ['3 to 7', '2 and 8', '1 and 9', 'Honours of no use to you'];

/** Why each pair example has its count of useful tiles. */
const PAIR_REASONS: Record<(typeof PAIR_EXAMPLES)[number]['pairs'], string> = {
  One: 'Only the two-sided blocks (6-7 characters and 3-4 bamboo) advance the hand. Drawing a third 9 of dots does not help because it is your only pair.',
  Two: 'Replacing the loose North with a second 3 of bamboo keeps both two-sided blocks and adds a second pair. Now a 3 of bamboo or a 9 of dots also gets you ready, leaving the other pair intact.',
  Three: 'Turning the two-sided 6-7 of characters into a third pair swaps an 8-tile shape for a 2-tile triplet draw, dropping your useful tiles by 6.',
};

/** Separate tiles or small groups on one line, with breathing room between them. */
function TileRow({ groups }: { groups: readonly string[] }) {
  return (
    <span className="strategy-tiles">
      {groups.map((group) => (
        <Tiles key={group} notation={group} />
      ))}
    </span>
  );
}

/** Some tiles, an arrow, and what they lead to. */
function Leads({
  from,
  meaning,
  to,
}: {
  from: string | readonly string[];
  meaning: string;
  to: string | readonly string[];
}) {
  return (
    <span className="basics__waits">
      {typeof from === 'string' ? <Tiles notation={from} /> : <TileRow groups={from} />}
      <span className="dora-pair__next" role="img" aria-label={meaning} />
      {typeof to === 'string' ? <Tiles notation={to} /> : <TileRow groups={to} />}
    </span>
  );
}

/** A hand after a pon: what is left, and the called group. */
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

/** A concise primer beyond tile efficiency, bridging into Riichi Book 1. */
export function Strategy({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Strategy" next={next} onLeave={onLeave}>
      <p>
        This optional primer covers the core ideas beyond basic tile efficiency, to bridge Tanyao's beginner
        guide into intermediate riichi strategy.
      </p>

      <Section title="Building a hand">
        <h3>The five blocks method</h3>
        <p>
          A winning hand needs four groups and a pair: <strong>five blocks</strong> in total. A block is a
          finished group, a pair, or two tiles working toward a group.
        </p>
        <p>
          You only hold 13 tiles between turns, so carrying a sixth block wastes space needed to upgrade weak
          blocks into stronger shapes or to hold safe tiles if someone declares riichi.
        </p>
        <HandRow notation={SIX_BLOCKS_EXAMPLE} />
        <p>
          This hand has six blocks. Cut the weakest one, the 8-9 edge block in bamboo (discarding the 9 first,
          then the 8), to drop back to five.
        </p>
        <p>
          Keeping room around five blocks lets you upgrade a weak shape into a stronger one. Drawing a 7 beside a
          4-6 gap block turns it into 4-6-7: now both 5 and 8 finish it, and dropping the 4 leaves a 6-7
          two-sided shape.
        </p>
        <span className="basics__waits">
          <Tiles notation={BETTER_BLOCK_EXAMPLE.before} />
          <span className="dora-pair__next" role="img" aria-label="becomes" />
          <Tiles notation={BETTER_BLOCK_EXAMPLE.after} />
          <span className="dora-pair__next" role="img" aria-label="upgraded to" />
          <Tiles notation={BETTER_BLOCK_EXAMPLE.upgraded} />
        </span>

        <h3>Shapes to keep</h3>
        <p>Single-block sequence shapes, best first, with what finishes each:</p>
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
          A <strong>loose tile</strong> does not belong to any block yet. When you have room, keep tiles that
          connect with the most draws (best first):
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
          Here West is a guest wind, neither your seat wind nor the prevalent wind. Dragons and your own winds are
          worth keeping longer, since a triplet scores a yaku.
        </p>

        <h3>Pairs</h3>
        <p>
          <strong>Two pairs</strong> span two blocks: either pair can become a triplet while the other stays your
          pair, giving up to 4 finishing tiles, and unlike a gap or edge shape you can pon either tile from any
          player.
        </p>
        <Leads
          from={TWO_PAIRS_SHAPE.shape.split(' ')}
          meaning="finished by"
          to={parseTiles(TWO_PAIRS_SHAPE.waits)}
        />
        <p>
          Having two pairs usually yields more useful tiles than one or three. Each hand below differs from the
          next by a single tile:
        </p>
        {PAIR_EXAMPLES.map(({ pairs, hand }) => (
          <div className="strategy-item" key={pairs}>
            <span>
              {pairs} {pairs === 'One' ? 'pair' : 'pairs'}: {usefulCount({ concealed: tiles(hand) }, riichi)}{' '}
              useful tiles
            </span>
            <HandRow notation={hand} />
            <p>{PAIR_REASONS[pairs]}</p>
          </div>
        ))}
        <p>With four pairs and weak sequence blocks, consider playing for Seven Pairs instead.</p>
      </Section>

      <Section title="Riichi">
        <p>
          When your hand is closed and ready, declaring <strong>riichi</strong> is usually the right move: it
          adds 1 han, opens the door to Ippatsu and uradora, and turns a modest hand into a real payout.
        </p>
        <HandRow notation={DECLARE_EXAMPLE} />
        <p className="basics__waits">
          Waits <TileRow groups={DECLARE_WAITS} />
        </p>
        <p>
          This hand already scores All Simples and Pinfu (2 han) even without riichi, so you have a real choice.
          Declaring riichi boosts its value, but it also locks your hand and warns the other players to defend.
        </p>
        <p>
          Staying quiet with a closed ready hand is called silent tenpai, or <strong>damaten</strong>. Because
          you need a yaku to win by ron, damaten only works when your hand already has one. Consider it when your
          hand is already big enough (such as a mangan on its own or enough points to win in all last), or when
          you want to stay flexible to improve a weak wait.
        </p>
      </Section>

      <Section title="Calling">
        <p>
          Opening your hand with pon or chii has a real cost: you give up riichi and uradora, several yaku lose a
          han or require a closed hand, and each call locks three tiles on the table, leaving fewer tiles in your
          hand to fold with if someone declares riichi.
        </p>
        <p>
          Call when it makes your hand <strong>fast</strong> or <strong>valuable</strong>, and know which yaku
          your open hand will score first. Do not open a hand that stays slow and cheap.
        </p>
        <h3>Call</h3>
        <AfterPon {...CALL_ADVICE_EXAMPLES.fast} />
        <p>This pon puts you straight into a two-sided ready hand with a Dragon Triplet yaku.</p>
        <h3>Do not call</h3>
        <AfterPon {...CALL_ADVICE_EXAMPLES.slow} />
        <p>Still far from ready, worth only 1 han, and three tiles shorter if you need to defend.</p>
      </Section>

      <Section title="Defence">
        <p>
          After an opponent declares riichi, a tile is <strong>safe</strong> from them if they cannot ron it.
          Other players may still win on it.
        </p>
        <h3>Their discards</h3>
        <p>
          Furiten makes every tile in their discards safe from them, along with any tile they let pass after
          declaring riichi.
        </p>
        <span className="basics__discards">
          <Tiles notation={THEIR_DISCARDS.tiles} sideways={THEIR_DISCARDS.riichi} />
        </span>

        <h3>Three apart: suji</h3>
        <p>
          A two-sided shape waits on two numbers three apart (2-3 waits on 1 and 4; 5-6 waits on 4 and 7). That
          divides each suit into three <strong>suji</strong> lines:
        </p>
        <ul className="strategy-suji">
          {SUJI_LINES.map((line) => {
            const label = line.map(rankOf).join('-');
            return (
              <li key={label}>
                <strong>{label}</strong>
                <TileRow groups={line} />
              </li>
            );
          })}
        </ul>
        <p>
          Because 4 is in their discards above, they cannot wait on 2-3 or 5-6 without being in furiten, making 1
          and 7 suji (safer against two-sided waits):
        </p>
        <Leads from={SUJI_TRAP_EXAMPLE.middle} meaning="makes suji" to={SUJI_TRAP_EXAMPLE.outer} />
        <p>
          Watch out for the one-way trap: a discarded 4 makes 1 and 7 suji, not the reverse. A 4 can come from
          either 2-3 or 5-6, so a discarded 1 alone does not rule out 5-6. To make a middle number (4, 5 or 6)
          suji, you need both outer numbers safe (both 1 and 7 for 4):
        </p>
        <Leads from={SUJI_TRAP_EXAMPLE.outer} meaning="both needed for" to={SUJI_TRAP_EXAMPLE.middle} />
        <p>
          Suji never guarantees safety: an opponent can still wait on a gap, an edge, a triplet or a single-tile
          pair wait.
        </p>

        <h3>Walls (all four seen)</h3>
        <p>
          Count your hand, all discards, called groups and dora indicators. If all four copies of a number are
          visible, nobody else holds one, forming a <strong>wall</strong> that blocks sequences past it:
        </p>
        <ul className="basics__costs">
          <li>All four 2s or 8s block 1-2-3 or 7-8-9, making 1 or 9 safer.</li>
          <li>All four 3s or 7s block every sequence using 1-2 or 8-9, making both outer numbers safer.</li>
        </ul>
        <ul>
          {FOUR_SEEN_EXAMPLES.map(({ seen, safer }) => (
            <li key={seen}>
              <Leads from={formatTiles([seen, seen, seen, seen])} meaning="makes safer" to={safer} />
            </li>
          ))}
        </ul>
        <p>
          Like suji, walls do not guarantee safety: an opponent can still be waiting on a pair or a single tile.
        </p>
      </Section>

      <Section title="Push or fold">
        <p>
          <strong>Push</strong> (play to win) when your hand is both fast and valuable enough to justify the
          risk. Otherwise <strong>fold</strong>: give up this hand and discard your safest tiles.
        </p>
        <h3>Push</h3>
        <HandRow notation={PUSH_EXAMPLE} />
        <p className="basics__waits">
          Waits <TileRow groups={PUSH_WAITS} />
        </p>
        <p>Ready on a two-sided wait with Half Flush and a Dragon Triplet: a mangan hand worth fighting for.</p>
        <h3>Fold</h3>
        <div className="strategy-item">
          <span className="basics__meaning">Their discards</span>
          <span className="basics__discards">
            <Tiles notation={THEIR_DISCARDS.tiles} sideways={THEIR_DISCARDS.riichi} />
          </span>
        </div>
        <div className="strategy-item">
          <span className="basics__meaning">Your hand</span>
          <HandRow notation={FOLD_EXAMPLE} />
        </div>
        <p>Far from ready and low in value. Fold with the tiles already in their discards:</p>
        <p className="basics__waits">
          <TileRow groups={SAFE_IN_HAND} />
        </p>
      </Section>

      <Section title="Going further">
        <p>
          This page is only a primer. For a full intermediate guide to hand building, calling, riichi judgement
          and defence, read Daina Chiba's{' '}
          <a className="strategy-link" href="https://dainachiba.github.io/RiichiBooks/">
            Riichi Book 1
          </a>
          .
        </p>
      </Section>
    </GuidePage>
  );
}
