import { GuidePage } from '../components/GuidePage';
import type { PageProps } from './chapters';

/** The first stop on the road. The words are a placeholder. */
export function Welcome({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Welcome" next={next} onLeave={onLeave}>
      <section>
        <p>Tanyao prepares you to play riichi mahjong with a real set.</p>
        <p>Follow the road down: read a guide, try a drill, then build hands.</p>
        <p>Nothing is locked. Tick off each stop when you are done with it.</p>
      </section>
    </GuidePage>
  );
}
