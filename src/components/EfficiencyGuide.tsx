import { EFFICIENCY_EXAMPLES, formatTiles, shapeHelp, type LevelConfig } from '../rules';
import { TileGroups } from './TileGroups';

/** What the review's words mean. The usual terms are given once, beside the plain ones. */
const TERMS: readonly (readonly [term: string, usual: string | null, meaning: string])[] = [
  ['Ready', 'tenpai', 'One tile from winning.'],
  ['2 from ready', 'shanten', 'At least two more tiles before you are ready.'],
  ['Useful', 'ukeire', 'Unseen tiles that bring you closer to ready, or win once you are.'],
  [
    '% efficient',
    null,
    'Your useful tiles as a share of the best discard’s, averaged over the scored discards. A step back from ready, or a dead end with nothing useful left, counts as 0.',
  ],
];

/** The heuristic the review measures by, and where it stops. */
export function EfficiencyGuide({ level }: { level: LevelConfig }) {
  return (
    <section aria-labelledby="efficiency-title">
      <h3 id="efficiency-title">Tile efficiency</h3>
      <p>Stay as close to ready as you can, then discard what leaves the most tiles that help.</p>
      <ul className="shape-guide">
        {EFFICIENCY_EXAMPLES.map(({ name, shape }) => {
          const { useful, upTo } = shapeHelp(level, shape);
          return (
            <li key={shape}>
              <span>{name}</span>
              <span className="shape-guide__row">
                <TileGroups notation={shape} />
                <span className="dora-pair__next" role="img" aria-label="helped by" />
                <TileGroups notation={formatTiles(useful)} />
                <span>up to {upTo} tiles</span>
              </span>
            </li>
          );
        })}
      </ul>
      <dl className="terms">
        {TERMS.map(([term, usual, meaning]) => (
          <div key={term}>
            <dt>
              {term}
              {usual && ` (${usual})`}
            </dt>
            <dd>{meaning}</dd>
          </div>
        ))}
      </dl>
      <p>
        Tile efficiency ignores what the hand is worth and what opponents are doing. At a real table,
        both matter.
      </p>
    </section>
  );
}
