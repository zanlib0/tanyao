import { GroupedHand } from '../components/GroupedHand';
import { GuidePage, Section, Tiles } from '../components/GuidePage';
import { LimitsTable } from '../components/LimitsTable';
import { HAN_EXAMPLE, HAN_SCAN, hanExample, LIMIT_HAN, withComma } from '../rules';
import type { PageProps } from './chapters';

const EXAMPLE = hanExample();

/** How to be sure of the han: a four-place scan order, a worked scan, and the limits. */
export function CountingHan({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Counting han" className="basics scoring" next={next} onLeave={onLeave}>
      <p>
        Scan a winning hand in four places so you do not miss any han, then use the limits table if the total reaches{' '}
        {LIMIT_HAN} or more.
      </p>

      <Section title="Four-place scan">
        <ol className="han-scan">
          {HAN_SCAN.map(({ id, title, items, note }, index) => (
            <li className="han-scan__place" key={id}>
              <h3>
                {index + 1}. {title}
              </h3>
              <ul className="han-scan__items">
                {items.map(({ name, detail, han, openNote }) => (
                  <li key={name}>
                    <span className="han-scan__name">
                      <strong>{name}</strong>
                      {detail && <span className="han-scan__detail">{detail}</span>}
                    </span>
                    <span className="han-scan__worth">
                      <b className="han-scan__han">{han}</b>
                      {openNote && <span className="han-scan__open">{openNote}</span>}
                    </span>
                  </li>
                ))}
              </ul>
              {note && <p className="han-scan__note">{note}</p>}
            </li>
          ))}
        </ol>

        <p>
          <strong>Open hands:</strong> once you call chii, pon or an open kan, closed-only yaku do not apply and some
          yaku lose 1 han (shown above).
        </p>
        <p>
          <strong>Replacements:</strong> stronger yaku replace weaker ones rather than stacking with them, such as
          Double Riichi replacing Riichi, Full Flush replacing Half Flush, and Fully Outside Hand replacing Half
          Outside Hand.
        </p>
        <p>This is an order to look in, not the full list of yaku.</p>
      </Section>

      <Section title="Worked scan">
        <GroupedHand win={EXAMPLE} label="Example hand" still />
        <p className="basics__inline">
          You declared riichi and won by tsumo on the 8 of bamboo, after the first turn (no Ippatsu). The dora
          indicator is <Tiles notation={HAN_EXAMPLE.doraIndicator} />, with no uradora.
        </p>
        <ol className="han-example" aria-label="Worked scan steps">
          {EXAMPLE.steps.map(({ place, title, detail, han }, index) => (
            <li key={place}>
              <span>
                <strong>
                  {index + 1}. {title}:
                </strong>{' '}
                {detail}
              </span>
              <b className="han-example__han">+{han}</b>
            </li>
          ))}
        </ol>
        <p>
          Total: <strong>{EXAMPLE.score.han} han</strong> ({EXAMPLE.score.limit}, a share of{' '}
          {withComma(EXAMPLE.score.share)}), so skip fu.
        </p>
      </Section>

      <Section title="Limits">
        <p>From {LIMIT_HAN} han, ignore fu: only the han count matters, and more han reaches higher limits.</p>
        <p>
          The limits form a 1-2-3-2-1 diamond by how many han values each tier covers: 1 for mangan (5), 2 for haneman
          (6-7), 3 for baiman (8-10), 2 for sanbaiman (11-12), and 1 for yakuman (13+).
        </p>
        <LimitsTable />
      </Section>
    </GuidePage>
  );
}
