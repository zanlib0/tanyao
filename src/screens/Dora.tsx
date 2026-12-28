import { DoraDiagram } from '../components/DoraDiagram';
import { GuidePage, Section } from '../components/GuidePage';
import { DORA_EXAMPLES } from '../rules';
import { Tile } from '../tiles/Tile';
import type { PageProps } from './chapters';

export function Dora({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Dora" next={next} onLeave={onLeave}>
      <p>Dora are bonus tiles, new each hand.</p>

      <Section title="Setting up">
        <p>
          After shuffling, and before anyone takes tiles, make a stack of two. Turn the top one face up: it
          is the indicator. Nobody draws these two.
        </p>
        <span className="dora-stack">
          <Tile faceDown />
          <Tile kind={DORA_EXAMPLES[0]![0]} tabIndex={-1} />
        </span>
      </Section>

      <Section title="Reading the indicator">
        <p>
          The <strong>dora</strong> is the next tile after the indicator, in the same suit. After 9 comes 1.
          Dragons go Green, Red, White, then Green again. Press any tile to try it.
        </p>
        <DoraDiagram />
      </Section>

      <Section title="What they are worth">
        <p>
          Each dora in your winning hand adds 1 han. Holding two adds 2. Dora are not yaku: a hand still
          needs a yaku to win.
        </p>
      </Section>

      <Section title="Uradora">
        <p>
          Win after declaring Riichi, and you also turn over the tile under the indicator. It points to the{' '}
          <strong>uradora</strong> in the same way. Each adds 1 han.
        </p>
      </Section>
    </GuidePage>
  );
}
