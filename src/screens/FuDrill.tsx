import type { ReactNode } from 'react';
import { FuPieceTiles } from '../components/FuPieceTiles';
import { useDrillStage } from '../game/useDrillStage';
import {
  dealFuPieces,
  fuOfPiece,
  PIECE_FU,
  ROUND_WIND,
  windName,
  type FuPiece,
} from '../rules';
import { DrillIntro, DrillRound } from './DrillParts';
import { FuChart } from './FuChart';
import { FuHands } from './FuHands';
import { FuPoints, PointsGuide } from './FuPoints';

const PIECE_NAMES = {
  sequence: 'Sequence',
  triplet: 'Triplet',
  kan: 'Closed Kan',
  pair: 'Pair',
  wait: 'Wait',
} as const;

const CALLED_NAMES = { triplet: 'Open triplet', kan: 'Open Kan' } as const;

/** What the tiles do not show and the fu depend on. */
function circumstance({ type, winning, won, seat }: FuPiece): string | null {
  if (type === 'triplet') {
    if (winning) return won === 'ron' ? 'Completed by Ron' : 'Completed by self-draw';
    return won === 'ron' ? 'Complete before the Ron' : null;
  }
  return seat ? `Seat ${windName(seat)}, round ${windName(ROUND_WIND)}` : null;
}

const ANSWERS = PIECE_FU.map((fu) => ({ name: String(fu), keys: String(fu) }));

/** The three sets, each with an address of its own. */
export const FU_SETS = [
  { name: 'Pieces', path: '/fu', about: 'What each piece of a hand is worth.' },
  { name: 'Hands', path: '/fu/hands', about: 'The total of a winning hand, open or closed.' },
  { name: 'Points', path: '/fu/points', about: 'What a closed hand pays, from its fu and han.' },
] as const;

/** Learning to count the fu of a hand, piece by piece and whole, then what it pays. */
export function FuDrill({
  path,
  onPath,
  next,
  onLeave,
}: {
  /** The address, which names the set. */
  path: string;
  onPath: (path: string) => void;
  next: ReactNode;
  onLeave: () => void;
}) {
  const set = FU_SETS.find((each) => each.path === path)!;
  const { stage, start, finish, leave, reset } = useDrillStage();

  if (stage === 'round' && set.name === 'Hands') {
    return <FuHands onDone={finish} onLeave={leave} />;
  }
  if (stage === 'round' && set.name === 'Points') {
    return <FuPoints onDone={finish} onLeave={leave} />;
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
          <div
            className="fu-asked"
            key={`${piece.type} ${piece.open} ${piece.tiles.join()} ${piece.winning} ${piece.won} ${piece.seat}`}
          >
            <FuPieceTiles piece={piece} />
            <p>
              {piece.open ? CALLED_NAMES[piece.type as 'triplet' | 'kan'] : PIECE_NAMES[piece.type]}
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
        onDone={finish}
        onLeave={leave}
      />
    );
  }
  const done = stage === 'done';
  return (
    <DrillIntro
      title={done ? 'All counted' : 'Fu'}
      done={done}
      next={next}
      onStart={start}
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
                onPath(other.path);
                reset();
              }}
            >
              {other.name}
            </button>
          ))}
        </div>
        <p>{set.about}</p>
      </div>
      {set.name === 'Points' ? <PointsGuide /> : <FuChart />}
    </DrillIntro>
  );
}
