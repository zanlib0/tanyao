import type { ReactNode } from 'react';
import { FuPieceTiles } from '../components/FuPieceTiles';
import { GuidePage } from '../components/GuidePage';
import {
  dealFuPieces,
  fuOfPiece,
  PIECE_FU,
  ROUND_WIND,
  windName,
  type FuPiece,
} from '../rules';
import type { PageProps } from './chapters';
import { DrillPage, DrillRound } from './DrillParts';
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
    if (winning) return won === 'ron' ? 'Completed by ron' : 'Completed by tsumo';
    return won === 'ron' ? 'Complete before the ron' : null;
  }
  return seat ? `Seat ${windName(seat)}, prevalent ${windName(ROUND_WIND)}` : null;
}

const ANSWERS = PIECE_FU.map((fu) => ({ name: String(fu), keys: String(fu) }));

/** Counting the fu of a hand, before the drills of it. */
export function CountingFu({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Counting fu" className="drill drill--guide" next={next} onLeave={onLeave}>
      <FuChart />
    </GuidePage>
  );
}

/** What fu and han pay, before the drill of it. */
export function FuToPoints({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Fu to points" className="drill drill--guide" next={next} onLeave={onLeave}>
      <PointsGuide />
    </GuidePage>
  );
}

/** One of the drills of fu, which opens on its first question. */
function drill(
  title: string,
  outcome: string,
  round: (title: string, onDone: () => void, onLeave: () => void) => ReactNode,
) {
  return function Drill({ next, onLeave }: PageProps) {
    return (
      <DrillPage
        title={title}
        outcome={outcome}
        next={next}
        onLeave={onLeave}
        round={(onDone) => round(title, onDone, onLeave)}
      />
    );
  };
}

export const FuPiecesDrill = drill('Fu drill: pieces', 'All 20 pieces counted', (title, onDone, onLeave) => (
  <DrillRound
    title={title}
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
    onDone={onDone}
    onLeave={onLeave}
  />
));

export const FuHandsDrill = drill('Fu drill: hands', 'All 10 hands counted', (title, onDone, onLeave) => (
  <FuHands title={title} onDone={onDone} onLeave={onLeave} />
));

export const PointsDrill = drill('Points drill', 'All 10 hands scored', (title, onDone, onLeave) => (
  <FuPoints title={title} onDone={onDone} onLeave={onLeave} />
));
