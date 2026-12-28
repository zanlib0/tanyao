import { GuidePage } from '../components/GuidePage';
import { YakuList } from '../components/YakuList';
import { addedYaku, getLevel } from '../rules';
import type { PageProps } from './chapters';

const junior = getLevel('junior');
const ADDED = addedYaku(junior);

export function JuniorYaku({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Junior yaku" next={next} onLeave={onLeave}>
      <p>
        Baby’s yaku still count. Junior adds {ADDED.length} more.
      </p>
      <p>
        A hand is <strong>open</strong> once you take a discard to make a group, other than your winning tile.
        Otherwise it is closed.
      </p>
      <section>
        <YakuList level={junior} ids={ADDED} open />
      </section>
    </GuidePage>
  );
}
