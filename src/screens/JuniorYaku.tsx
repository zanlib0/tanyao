import { GuidePage } from '../components/GuidePage';
import { YakuList } from '../components/YakuList';
import { addedYaku, getLevel, type YakuId } from '../rules';
import type { PageProps } from './chapters';

const junior = getLevel('junior');
const ADDED = addedYaku(junior);

/** What the one-line explanations leave out at a table. */
const NOTES: Partial<Record<YakuId, string>> = {
  chiitoitsu: 'The pairs must all be different, so four of a kind is not two pairs.',
};

export function JuniorYaku({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Junior yaku" next={next} onLeave={onLeave}>
      <p>
        Junior adds {ADDED.length} more yaku. The Baby yaku are still used.
      </p>
      <p>
        A hand is <strong>open</strong> once you call chii or pon to make a group. Otherwise it is <strong>closed</strong>.
      </p>
      <section>
        <YakuList level={junior} ids={ADDED} notes={NOTES} open />
      </section>
    </GuidePage>
  );
}
