import { useState } from 'react';
import {
  askFuriten,
  formatTiles,
  FURITEN_STEPS,
  furitenTable,
  YAKU_RULES,
  type FuritenAnswer,
  type LetGo,
  type Tile,
} from '../rules';
import { CallTable } from './CallTable';
import { Tiles } from './GuidePage';
import { Piece } from './Piece';
import { Roving } from './Roving';
import { StepDiagram } from './StepDiagram';
import { Tile as TileFace } from '../tiles/Tile';

/** What happens at each step, and what that makes of the 5 and the 9. */
const STEPS = [
  { event: 'Across has discarded a 9 of dots.', result: 'The 9 is safe, even against a 78. The 5 is not.' },
  { event: 'Left discards a 5 of dots and Across does not call ron.', result: 'The 5 is safe now.' },
  { event: 'Across draws and discards.', result: 'Their hand may have changed, so the 5 is no longer safe. The 9 still is.' },
  { event: 'Across calls riichi, lets another 5 go, then draws.', result: 'The 5 is safe for the rest of the hand.' },
] as const;

const HAND = furitenTable(0).hand;
/** Asked about before anything is pressed: the 5, once it is safe for good. */
const OPENING_TILE = HAND.find(({ kind }) => kind === '5p')!;

const SAFE: Readonly<Record<LetGo['how'], string>> = {
  discarded: 'Safe for the whole hand.',
  passed: 'Safe until Across draws.',
  'passed-after-riichi': 'Safe for the rest of the hand.',
};
const WHOSE = { you: 'your', left: "Left's", across: "Across's", right: "Right's" } as const;

/** The hand Across really has, never seen. */
function AcrossHand({ coming }: { coming: readonly Tile[] }) {
  return (
    <span className="across-hand" role="group" aria-label="Across's hand">
      {HAND.map((_, at) => {
        // The last places hold what they discard next, so that those tiles are seen to leave the hand.
        const tile = coming[at - (HAND.length - coming.length)] ?? { id: 1000 + at, kind: '1m' };
        return <Piece key={tile.id} tile={tile} faceDown tabIndex={-1} />;
      })}
    </span>
  );
}

/**
 * An example of a hand that waits on the tile asked about, group by group with the part that waits
 * marked. Its tiles are no `Piece`s: they are not on the table, and never come from Across's hand.
 */
function PossibleHand({ answer }: { answer?: FuritenAnswer }) {
  return (
    <div className="possible-hand" role="group" aria-label="A hand Across might have">
      <span aria-hidden="true">A hand Across might have</span>
      <span className="possible-hand__tiles">
        {answer ? (
          answer.groups.map((group, index) => (
            <span
              key={index}
              className={index === answer.groups.length - 1 ? 'group possible-hand__waiting' : 'group'}
            >
              {group.map((kind, at) => (
                <TileFace key={at} kind={kind} tabIndex={-1} />
              ))}
            </span>
          ))
        ) : (
          <span className="possible-hand__none" aria-hidden="true">
            ?
          </span>
        )}
      </span>
    </div>
  );
}

function Answer({ waits, yaku, furiten }: FuritenAnswer) {
  const hand = (
    <>
      If they had this hand, waiting on <Tiles notation={formatTiles(waits)} />
    </>
  );
  if (!furiten) {
    return (
      <>
        <strong>Not safe.</strong> {hand}, they could call ron with{' '}
        {yaku.map((id) => YAKU_RULES[id]!.name).join(' and ')}.
      </>
    );
  }
  const { how, tile, from } = furiten;
  const it = <Tiles notation={tile.kind} />;
  return (
    <>
      <strong>{SAFE[how]}</strong> {hand}, they would be in furiten: they{' '}
      {from ? (
        <>
          did not call ron on {WHOSE[from]} {it}
        </>
      ) : (
        <>discarded {it}</>
      )}
      {how === 'passed-after-riichi' && ' after riichi'}.
    </>
  );
}

/**
 * Whether each tile of your hand is safe from Across, as the hand goes on. Pressing one only asks:
 * an example of a hand that waits on it is shown, apart from the one they hold face down. It opens
 * on a finished example.
 */
export function FuritenDiagram() {
  const [step, setStep] = useState(FURITEN_STEPS - 1);
  const [asked, setAsked] = useState<Tile | undefined>(OPENING_TILE);
  const table = furitenTable(step);
  const answer = asked && askFuriten(step, asked.kind);

  return (
    <StepDiagram
      step={step}
      steps={STEPS.map(({ event, result }) => `${event} ${result}`)}
      onStep={(other) => {
        setStep(other);
        setAsked(undefined);
      }}
    >
      {(next) => (
        <div className="furiten-table">
          <PossibleHand answer={answer} />
          <p className="furiten-answer" aria-live="polite">
            {answer ? <Answer {...answer} /> : `${STEPS[step]!.event} Press a tile in your hand.`}
          </p>
          <CallTable table={table} corner={next} marked={answer?.furiten?.tile} acrossHand={<AcrossHand coming={table.coming} />}>
            <Roving className="call-table__hand" label="Your hand" count={HAND.length} start={HAND.indexOf(OPENING_TILE)}>
              {(tabIndex) =>
                HAND.map((tile, at) => (
                  <Piece
                    key={tile.id}
                    tile={tile}
                    selected={tile === asked}
                    tabIndex={tabIndex(at)}
                    onPress={() => setAsked(tile)}
                  />
                ))
              }
            </Roving>
          </CallTable>
        </div>
      )}
    </StepDiagram>
  );
}
