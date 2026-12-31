import { useRef, useState } from 'react';
import { getLevel, hanWin, YAKU_RULES } from '../rules';
import { HanTable } from './HanTable';
import { PaymentTable, PayStep } from './PaymentTable';

/** The best hand Baby has: every yaku of the level at once. */
const BABY_MOST = getLevel('baby').yaku.reduce((sum, id) => sum + YAKU_RULES[id]!.han, 0);

/** A win in Baby, on the han table: its share, then who pays how many. It opens on the best, not yet paid. */
export function PaymentDiagram() {
  const [han, setHan] = useState(BABY_MOST);
  const [ron, setRon] = useState(false);
  const [paid, setPaid] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  return (
    <div className="pay-diagram" ref={root}>
      <HanTable
        max={BABY_MOST}
        picked={han}
        onPick={(other) => {
          setHan(other);
          setPaid(false);
        }}
      />
      <div className="pay-diagram__win">
        <span className="pay-diagram__choices" role="group" aria-label="Won by">
          {[false, true].map((other) => (
            <button
              key={String(other)}
              type="button"
              className="button"
              aria-pressed={other === ron}
              onClick={() => {
                setRon(other);
                setPaid(false);
              }}
            >
              {other ? 'Ron' : 'Tsumo'}
            </button>
          ))}
        </span>
        <PaymentTable win={hanWin(han, ron ? 'across' : undefined)} paid={paid} />
        <PayStep root={root} paid={paid} onPaid={setPaid} />
      </div>
    </div>
  );
}
