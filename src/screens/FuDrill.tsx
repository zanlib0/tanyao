import { useState, type ReactNode } from 'react';
import { kanFaceDown } from '../components/Kans';
import {
  dealFuPieces,
  fuOfPiece,
  GUIDE_HANDS,
  GUIDE_PIECES,
  parseTiles,
  PIECE_FU,
  ROUND_WIND,
  windName,
  type FuPiece,
} from '../rules';
import { Tile } from '../tiles/Tile';
import { DrillIntro, DrillRound } from './DrillParts';
import { FuHands } from './FuHands';
import { FuPoints, PointsGuide } from './FuPoints';

/** The tiles of a piece, as they lie at the table, with the winning tile apart. */
function PieceTiles({ piece: { type, tiles, winning } }: { piece: FuPiece }) {
  return (
    <span className="fu-piece">
      <span className="group">
        {tiles.map((kind, index) => {
          const down = type === 'kan' && kanFaceDown(index);
          return <Tile key={index} kind={down ? undefined : kind} faceDown={down} tabIndex={-1} />;
        })}
      </span>
      {winning && <Tile kind={winning} winning tabIndex={-1} />}
    </span>
  );
}

const PIECE_NAMES = {
  sequence: 'Sequence',
  triplet: 'Triplet',
  kan: 'Closed Kan',
  pair: 'Pair',
  wait: 'Wait',
} as const;

/** What the tiles do not show and the fu depend on. */
function circumstance({ type, winning, won, seat }: FuPiece): string | null {
  if (type === 'triplet') {
    if (winning) return won === 'ron' ? 'Completed by Ron' : 'Completed by self-draw';
    return won === 'ron' ? 'Complete before the Ron' : null;
  }
  return seat ? `Seat ${windName(seat)}, round ${windName(ROUND_WIND)}` : null;
}

function Pieces({ pieces, labels }: { pieces: readonly FuPiece[]; labels: readonly string[] }) {
  return (
    <ul className="fu-guide__pieces">
      {pieces.map((piece, index) => (
        <li key={index}>
          <PieceTiles piece={piece} />
          <span>{labels[index]}</span>
          <span className="fu-guide__fu">{fuOfPiece(piece).fu}</span>
        </li>
      ))}
    </ul>
  );
}

/** A whole hand, small, with a gap between its groups. */
function HandTiles({ notation }: { notation: string }) {
  return (
    <span className="groups fu-guide__hand">
      {notation.split(' ').map((group) => (
        <PieceTiles key={group} piece={{ type: 'sequence', tiles: parseTiles(group) }} />
      ))}
    </span>
  );
}

function Step({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li>
      <h2>{title}</h2>
      {children}
    </li>
  );
}

/** How fu are counted, before a round and again after one. */
function Guide() {
  const { sevenPairs, pinfu, start, example } = GUIDE_HANDS;
  return (
    <ol className="fu-guide">
      <Step title="1. Two hands are fixed">
        <p>Seven Pairs is {sevenPairs.fu} fu.</p>
        <HandTiles notation={sevenPairs.tiles} />
        <p>
          Pinfu is {pinfu.selfDraw} by self-draw, {pinfu.ron} by Ron.
        </p>
        <HandTiles notation={pinfu.tiles} />
      </Step>
      <Step title="2. Otherwise, start with">
        <p>
          {start.selfDraw} for a self-draw, {start.ron} for a closed Ron.
        </p>
      </Step>
      <Step title="3. Add the extras">
        <div className="fu-guide__extras">
          <section>
            <h3>Triplet</h3>
            <p>
              2 fu. Double if concealed. Double if 1, 9 or an honour. A Kan is four times the triplet.
              A triplet completed by Ron is not concealed.
            </p>
            <Pieces
              pieces={GUIDE_PIECES.triplets}
              labels={['Completed by Ron', 'Concealed', 'Concealed 9s', 'Kan of 9s']}
            />
          </section>
          <section>
            <h3>Pair</h3>
            <p>2 fu for dragons, the seat wind or the round wind. 4 if it is both winds.</p>
            <Pieces pieces={GUIDE_PIECES.pairs} labels={['Dragons', 'Seat and round wind']} />
          </section>
          <section>
            <h3>Wait</h3>
            <p>2 fu if closed, edge or single.</p>
            <Pieces pieces={GUIDE_PIECES.waits} labels={['Closed', 'Edge', 'Single']} />
          </section>
        </div>
      </Step>
      <Step title="4. Round up to the next 10">
        <p>A self-drawn hand:</p>
        <span className="groups fu-guide__hand">
          {example.pieces.map((piece, index) => (
            <PieceTiles key={index} piece={piece} />
          ))}
        </span>
        <p>
          {example.adds.join(' + ')} = {example.sum}, so {example.total} fu.
        </p>
        <h3>Shortcut</h3>
        <p>
          A self-draw is 30 unless the extras pass 8. A closed Ron is 40 unless they pass 10.
        </p>
      </Step>
    </ol>
  );
}

const ANSWERS = PIECE_FU.map((fu) => ({ name: String(fu), keys: String(fu) }));

/** The three sets, each with an address of its own. */
export const FU_SETS = [
  { name: 'Pieces', path: '/fu', about: 'What each piece of a hand is worth.' },
  { name: 'Hands', path: '/fu/hands', about: 'The total of a winning hand. All are closed, with Riichi.' },
  { name: 'Points', path: '/fu/points', about: 'What a closed hand pays, from its fu and han.' },
] as const;

type FuSet = (typeof FU_SETS)[number];

/** Learning to count the fu of a closed hand, piece by piece and whole, then what it pays. */
export function FuDrill({
  set,
  onSet,
  onLeave,
}: {
  /** The set the address names. */
  set: FuSet;
  onSet: (set: FuSet) => void;
  onLeave: () => void;
}) {
  const [stage, setStage] = useState<'before' | 'round' | 'done'>('before');

  if (stage === 'round' && set.name === 'Hands') {
    return <FuHands onDone={() => setStage('done')} onLeave={onLeave} />;
  }
  if (stage === 'round' && set.name === 'Points') {
    return <FuPoints onDone={() => setStage('done')} onLeave={onLeave} />;
  }
  if (stage === 'round') {
    return (
      <DrillRound
        title="Fu"
        prompt="How much fu?"
        deal={dealFuPieces}
        answers={ANSWERS}
        answerTo={(piece) => String(fuOfPiece(piece).fu)}
        show={(piece) => (
          <div className="fu-asked" key={`${piece.type} ${piece.tiles.join()} ${piece.winning} ${piece.won} ${piece.seat}`}>
            <PieceTiles piece={piece} />
            <p>
              {PIECE_NAMES[piece.type]}
              <span className="fu-asked__circumstance">{circumstance(piece)}</span>
            </p>
          </div>
        )}
        correct={(piece, wrong) => {
          const { fu, reason, working } = fuOfPiece(piece);
          return (
            <>
              <span className="drill__meaning">
                {fu} fu, not {wrong}
              </span>
              <span className="drill__mnemonic">{reason}</span>
              {working && <span className="drill__mnemonic">{working}</span>}
            </>
          );
        }}
        onDone={() => setStage('done')}
        onLeave={onLeave}
      />
    );
  }
  const done = stage === 'done';
  return (
    <DrillIntro
      title={done ? 'All counted' : 'Fu'}
      start={done ? 'Again' : 'Start'}
      onStart={() => setStage('round')}
      onLeave={onLeave}
    >
      <div className="fu-sets">
        <div className="drill__sets" role="group" aria-label="Set">
          {FU_SETS.map((other) => (
            <button
              key={other.name}
              type="button"
              className="button"
              aria-pressed={other === set}
              onClick={() => {
                if (other === set) return;
                onSet(other);
                setStage('before');
              }}
            >
              {other.name}
            </button>
          ))}
        </div>
        <p>{set.about}</p>
      </div>
      {set.name === 'Points' ? <PointsGuide /> : <Guide />}
    </DrillIntro>
  );
}
