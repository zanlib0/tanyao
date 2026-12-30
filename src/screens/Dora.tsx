import { DoraDiagram } from '../components/DoraDiagram';
import { GuidePage, Section } from '../components/GuidePage';
import { DORA_EXAMPLES } from '../rules';
import { Tile } from '../tiles/Tile';
import type { PageProps } from './chapters';

export function Dora({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Dora" next={next} onLeave={onLeave}>
      <p><strong>Dora</strong> are tiles that increase the value of your hand. They change with each hand.</p>

      <Section title="Setting up">
        <p>
          After shuffling, and before anyone takes tiles, make a stack of two. Turn the top one face up: it
          is the <strong>dora indicator</strong>. These two tiles are never drawn.
        </p>
        <span className="dora-stack">
          <Tile faceDown />
          <Tile kind={DORA_EXAMPLES[0]![0]} tabIndex={-1} />
        </span>
      </Section>

      <Section title="Reading the indicator">
        <p>
          The <strong>dora</strong> is the next tile after the indicator in the same suit. If the indicator is a 9, 1 is the dora. For dragons, the order is Green, Red, White, and back to Green. (To remember: in English they’re in the alphabetical order.)
        </p>
        <p>
          Press any tile below to mark it as indicator and see what the dora is for that indicator.
        </p>
        <DoraDiagram />
      </Section>

      <Section title="Dora value">
        <p>
          Each dora in your winning hand adds 1 han. So, having two dora tiles in your hand adds 2 han, three dora is 3 han, and so on.
        </p>
        <p>
          Remember that dora are not yaku. A hand with just dora but no yaku cannot win.
        </p>
      </Section>

      <Section title="Uradora">
        <p>
          If you win after declaring riichi, turn over the hidden tile under the main dora indicator. It points to the <strong>uradora</strong> (hidden dora) in the same way. Each uradora also adds 1 han.
        </p>
      </Section>

      <Section title="Strategy around dora">
        <p>Dora is often the source of most value in a hand. It can elevate point values of hands with mediocre yaku into high han values. It’s a good idea to note what tile is the dora at the beginning of the hand and play around keeping or accepting the dora in the hand.</p>
      </Section>
    </GuidePage>
  );
}
