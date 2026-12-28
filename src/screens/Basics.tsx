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
          <p>There are three numbered suits in mahjong. Each suit has tiles from 1 to 9.</p>
          <ul className="basics__suits">
            {SUITS.map(({ name, tiles }) => (
              <li key={name}>
                <span>{name}</span>
                <Tiles notation={tiles} />
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Groups and pairs">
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
          <p>Sequences and triplets are both groups.</p>
        </Section>

        <Section title="The goal of mahjong">
          <p>The first player to complete a hand wins. In Baby, that is three groups and a pair.</p>
          <ul className="basics__hand">
            {COMPLETE_HAND.map(({ name, tiles }, index) => (
              <li key={index}>
                <Tiles notation={tiles} />
                <span>{name}</span>
              </li>
            ))}
          </ul>
          <p>From Junior on, you need four groups and a pair.</p>
        </Section>

        <Section title="Turns">
          <ol className="basics__turn">
            <li>
              <span>Each turn, draw one tile…</span>
              <span className="basics__row">
                <Tiles notation={TURN.before} />
                <Tile kind={TURN.drawn} drawn tabIndex={-1} />
              </span>
            </li>
            <li>
              <span>…then discard one.</span>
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
          <p>When a draw completes your hand, press Win instead of discarding.</p>
        </Section>

        <Section title="Yaku and han">
          <p>
            A <strong>yaku</strong> (“role” in Japanese) is a pattern or condition that earns a winning
            hand points.
          </p>
          <p>
            Each yaku is worth a number of <strong>han</strong>: the more han, the more points.
          </p>
        </Section>
      </main>
    </>
  );
}
