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

/** Yaku on a chapter page, each with its han and a hand that has it. */
export function YakuList({
  level,
  ids,
  open = false,
}: {
  level: LevelConfig;
  ids: readonly YakuId[];
  /** Says too what each is worth in an open hand. */
  open?: boolean;
}) {
  return (
    <ul className="basics__yaku">
      {ids.map((id) => (
        <li key={id}>
          <h3>
            {YAKU_RULES[id]!.name} <span>{YAKU_RULES[id]!.han} han</span>
          </h3>
          {open && <p className="basics__open">{openValue(YAKU_RULES[id]!)}</p>}
          <HandRow notation={yakuExample(level, id)} />
          <p>{yakuExplanation(level, id)}</p>
        </li>
      ))}
    </ul>
  );
}
