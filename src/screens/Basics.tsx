import { useEffect, useRef, type ReactNode } from 'react';
import { TopBar } from '../components/TopBar';
import { COMPLETE_HAND, BASIC_GROUPS, parseTiles, SUITS, tileName, TURN } from '../rules';
import { Tile } from '../tiles/Tile';

/** Pictures, not controls: read out by name, but no stops for the Tab key. */
function Tiles({ notation }: { notation: string }) {
  return (
    <span className="group">
      {parseTiles(notation).map((kind, index) => (
        <Tile key={index} kind={kind} tabIndex={-1} />
      ))}
    </span>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

/** What a newcomer needs before a first hand. Something to read, in one page. */
export function Basics({
  play,
  onPlay,
  onLeave,
}: {
  /** The level a new player is on the way to. */
  play: string | null;
  onPlay: () => void;
  onLeave: () => void;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    title.current!.focus({ preventScroll: true });
  }, []);

  return (
    <>
      <TopBar pinned title="Basics" titleRef={title} onBack={onLeave}>
        {play && (
          <button type="button" className="button button--primary" onClick={onPlay}>
            Play {play}
          </button>
        )}
      </TopBar>
      <main className="basics">
        <Section title="Three suits">
          <ul className="basics__suits">
            {SUITS.map(({ name, tiles }) => (
              <li key={name}>
                <span>{name}</span>
                <Tiles notation={tiles} />
              </li>
            ))}
          </ul>
          <p>Each runs from 1 to 9, with four of every tile. The bird is the 1 of bamboo.</p>
        </Section>

        <Section title="Melds and pairs">
          <ul className="basics__groups">
            {BASIC_GROUPS.map(({ name, tiles, meaning }) => (
              <li key={name}>
                <Tiles notation={tiles} />
                <span>
                  {name}
                  <span className="basics__meaning">{meaning}</span>
                </span>
              </li>
            ))}
          </ul>
          <p>Sequences and triplets are both melds.</p>
        </Section>

        <Section title="The goal">
          <p>In Baby, make three melds and a pair.</p>
          <ul className="basics__hand">
            {COMPLETE_HAND.map(({ name, tiles }, index) => (
              <li key={index}>
                <Tiles notation={tiles} />
                <span>{name}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="A turn">
          <ol className="basics__turn">
            <li>
              <span>Draw one</span>
              <span className="basics__row">
                <Tiles notation={TURN.before} />
                <Tile kind={TURN.drawn} drawn tabIndex={-1} />
              </span>
            </li>
            <li>
              <span>Discard one</span>
              <span className="basics__row">
                <Tiles notation={TURN.after} />
                <Tile
                  kind={TURN.discarded}
                  label={`${tileName(TURN.discarded)}, discarded`}
                  tabIndex={-1}
                />
              </span>
            </li>
          </ol>
          <p>Repeat until your hand is complete, then press Win. Spotting it is up to you.</p>
        </Section>

        <Section title="Yaku and han">
          <p>A yaku is a feature that earns a winning hand points, such as using only 2 to 8.</p>
          <p>Han are what each yaku is worth: the more han, the more points.</p>
        </Section>
      </main>
    </>
  );
}
