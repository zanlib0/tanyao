import type { ReactNode } from 'react';
import { GuidePage } from '../components/GuidePage';
import { shuffle, type DrillSet } from '../rules';
import { Tile } from '../tiles/Tile';
import { DrillPage, DrillRound } from './DrillParts';

/** One set of the tiles that cannot be counted, each with what it means and how to remember it. */
export function TileGuide({ set, next, onLeave }: { set: DrillSet; next: ReactNode; onLeave: () => void }) {
  return (
    <GuidePage title={set.name} next={next} onLeave={onLeave}>
      {set.notes.length > 0 && (
        <section>
          {set.notes.map((note) => (
            <p key={note}>{note}</p>
          ))}
        </section>
      )}
      <ul className="drill__tiles" aria-label={set.name}>
        {set.tiles.map(({ kind, meaning, mnemonic }) => (
          <li key={kind}>
            <Tile kind={kind} picture traced />
            <span>
              <span className="drill__meaning">{meaning}</span>
              {mnemonic && <span className="drill__mnemonic">{mnemonic}</span>}
            </span>
          </li>
        ))}
      </ul>
    </GuidePage>
  );
}

/** Naming the tiles of a set from memory, after its guide. */
export function MemoryDrill({ set, next, onLeave }: { set: DrillSet; next: ReactNode; onLeave: () => void }) {
  const title = 'Memory drill';
  return (
    <DrillPage
      title={title}
      outcome={`All ${set.tiles.length} named`}
      next={next}
      onLeave={onLeave}
      round={(onDone) => (
        <DrillRound
          title={title}
          prompt="Which tile is this?"
          deal={(random) => shuffle(set.tiles, random)}
          answers={set.tiles.map(({ meaning }, index) => ({ name: meaning, keys: String(index + 1) }))}
          answerTo={({ meaning }) => meaning}
          show={({ kind, meaning }, missed) => (
            <Tile
              key={kind}
              kind={kind}
              label={missed ? meaning : 'Tile to name'}
              traced={missed}
              tabIndex={-1}
            />
          )}
          correct={({ meaning, mnemonic }, wrong) => (
            <>
              <span className="drill__meaning">
                {meaning}, not {wrong}
              </span>
              {mnemonic && <span className="drill__mnemonic">{mnemonic}</span>}
            </>
          )}
          onDone={onDone}
          onLeave={onLeave}
        />
      )}
    />
  );
}
