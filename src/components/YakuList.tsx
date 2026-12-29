import { Fragment, type ReactNode } from 'react';
import {
  openHan,
  YAKU_RULES,
  yakuExample,
  yakuExplanation,
  type LevelConfig,
  type YakuId,
  type YakuRule,
} from '../rules';
import { HandRow } from './GuidePage';

function openValue(rule: YakuRule): string {
  const han = openHan(rule);
  if (han === null) return 'Closed only';
  return han === rule.han ? 'Same when open' : `${han} han when open`;
}

/** Yaku on a chapter page, each with its han and a hand that has it. With fu, a yakuman has no han. */
export function YakuList({
  level,
  ids,
  open = false,
  hands = true,
  notes,
  after,
}: {
  level: LevelConfig;
  ids: readonly YakuId[];
  /** Says too what each is worth in an open hand. */
  open?: boolean;
  /** Each with a hand that has it. */
  hands?: boolean;
  /** What playing it at a table needs beyond the explanation. */
  notes?: Partial<Record<YakuId, string>>;
  /** Entries of the page's own, each to follow a yaku. */
  after?: Partial<Record<YakuId, ReactNode>>;
}) {
  return (
    <ul className="basics__yaku">
      {ids.map((id) => (
        <Fragment key={id}>
          <li>
            <h3>
              {YAKU_RULES[id]!.name}
              {!(level.scoring === 'fu' && YAKU_RULES[id]!.yakuman) && (
                <>
                  {' '}
                  <span>{YAKU_RULES[id]!.han} han</span>
                </>
              )}
            </h3>
            {open && <p className="basics__open">{openValue(YAKU_RULES[id]!)}</p>}
            {hands && <HandRow notation={yakuExample(level, id)} kans />}
            <p>{yakuExplanation(level, id)}</p>
            {notes?.[id] && <p>{notes[id]}</p>}
          </li>
          {after?.[id]}
        </Fragment>
      ))}
    </ul>
  );
}
