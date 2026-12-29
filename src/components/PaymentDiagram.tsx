import { useRef, useState } from 'react';
import { hanWin } from '../rules';
import { HanTable } from './HanTable';
import { PaymentTable, PayStep } from './PaymentTable';

/** The best hand Baby has, won by Tsumo. */
const EXAMPLE_HAN = 3;

/** A win on the han table: its share, then who pays how many. It opens on one already paid. */
export function PaymentDiagram() {
  const [han, setHan] = useState(EXAMPLE_HAN);
  const [ron, setRon] = useState(false);
  const [paid, setPaid] = useState(true);
  const root = useRef<HTMLDivElement>(null);

  return (
    <div className="pay-diagram" ref={root}>
      <HanTable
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
