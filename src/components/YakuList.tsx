import { YAKU_RULES, yakuExample, yakuExplanation, type LevelConfig, type YakuId } from '../rules';
import { HandRow } from './GuidePage';

/** Yaku on a chapter page, each with its han and a hand that has it. */
export function YakuList({ level, ids }: { level: LevelConfig; ids: readonly YakuId[] }) {
  return (
    <ul className="basics__yaku">
      {ids.map((id) => (
        <li key={id}>
          <h3>
            {YAKU_RULES[id]!.name} <span>{YAKU_RULES[id]!.han} han</span>
          </h3>
          <HandRow notation={yakuExample(level, id)} />
          <p>{yakuExplanation(level, id)}</p>
        </li>
      ))}
    </ul>
  );
}
