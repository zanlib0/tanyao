import { GuidePage, HandRow, Section, Tiles } from '../components/GuidePage';
import {
  DISCARD_CHOICE_EXAMPLE,
  EFFICIENCY_EXAMPLES,
  formatTiles,
  getLevel,
  ONE_AWAY_EXAMPLE,
  parseTiles,
  READY_EXAMPLE,
  readyExampleWaits,
  shapeHelp,
  usefulCount,
  usefulKinds,
} from '../rules';
import type { PageProps } from './chapters';

const baby = getLevel('baby');
const handOf = (notation: string) => ({ concealed: parseTiles(notation.replaceAll(' ', '')) });

/** The one strategy the app trains, in Baby's terms. */
export function Efficiency({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Tile efficiency" next={next} onLeave={onLeave}>
      <p>Tile efficiency means choosing discards that get your hand ready quickly.</p>

      <Section title="Ready">
        <p>
          A hand is <strong>ready</strong> (“tenpai” in Japanese) when it is one tile from winning. The tiles that
          would complete it are its <strong>waits</strong>.
        </p>
        <HandRow notation={READY_EXAMPLE} />
        <p className="basics__waits">
          Waits <Tiles notation={formatTiles(readyExampleWaits())} />
        </p>
        <p>You can only win from a ready hand, so get there early. Once you are ready:</p>
        <ul>
          <li>
            <strong>Tsumo</strong>: your own draw can win.
          </li>
          <li>
            <strong>Ron</strong>: so can anyone’s discard. That is three more players who can give you a wait.
          </li>
          <li>
            <strong>Riichi</strong>: you can declare it, which gives you the yaku that Ron needs.
          </li>
        </ul>
      </Section>

      <Section title="Getting ready">
        <p>This hand is one tile from ready.</p>
        <HandRow notation={ONE_AWAY_EXAMPLE} />
        <p>
          Tiles that bring a hand closer are <strong>useful</strong>. Draw any of these, discard the loose tile, and
          you are ready:
        </p>
        <p className="basics__waits">
          <Tiles notation={formatTiles(usefulKinds(handOf(ONE_AWAY_EXAMPLE), baby))} />
        </p>
      </Section>

      <Section title="Choosing a discard">
        <p>First stay as close to ready as you can. Then keep the most tiles that help.</p>
        <HandRow notation={DISCARD_CHOICE_EXAMPLE.hand} />
        <p>Two discards make this hand ready:</p>
        <ul className="efficiency-choices">
          {DISCARD_CHOICE_EXAMPLE.choices.map(({ discard, rest }) => (
            <li key={discard}>
              <span className="basics__waits">
                Discard <Tiles notation={discard} />
              </span>
              <span className="basics__waits">
                Waits <Tiles notation={formatTiles(usefulKinds(handOf(rest), baby))} />
                <span>{usefulCount(handOf(rest), baby)} tiles</span>
              </span>
            </li>
          ))}
        </ul>
        <p>The first is better: twice as many tiles win.</p>
      </Section>

      <Section title="Shapes">
        <p>Two tiles can become a sequence. Some shapes have more tiles that finish them.</p>
        <ul className="shape-guide">
          {EFFICIENCY_EXAMPLES.map(({ name, shape }) => {
            const { useful, upTo } = shapeHelp(baby, shape);
            return (
              <li key={shape}>
                <span>{name}</span>
                <span className="shape-guide__row">
                  <Tiles notation={shape} />
                  <span className="dora-pair__next" role="img" aria-label="finished by" />
                  <Tiles notation={formatTiles(useful)} />
                  <span>up to {upTo} tiles</span>
                </span>
              </li>
            );
          })}
        </ul>
        <p>Keep finished groups: splitting one usually takes you further from ready.</p>
        <p>Keep your only pair too: a winning hand needs one.</p>
      </Section>
    </GuidePage>
  );
}
