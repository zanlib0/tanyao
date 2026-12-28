import { EfficiencyGuide } from '../components/EfficiencyGuide';
import { GuidePage } from '../components/GuidePage';
import { getLevel } from '../rules';
import type { PageProps } from './chapters';

/** The one strategy the app trains, in Baby's terms. */
export function Efficiency({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Tile efficiency" next={next} onLeave={onLeave}>
      <section>
        <EfficiencyGuide level={getLevel('baby')} still />
      </section>
    </GuidePage>
  );
}
