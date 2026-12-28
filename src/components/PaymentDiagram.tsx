import { useRef, useState } from 'react';
import { usePay } from '../motion/pay';
import { hanWin } from '../rules';
import { HanTable } from './HanTable';
import { PaymentTable } from './PaymentTable';

/** The best hand Baby has, won by Tsumo. */
const EXAMPLE_HAN = 3;

/** A win on the han table: what it is worth, then who pays. It opens on one already paid. */
export function PaymentDiagram() {
  const [han, setHan] = useState(EXAMPLE_HAN);
  const [ron, setRon] = useState(false);
  const [paid, setPaid] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  const pay = usePay(root);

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
        <button
          type="button"
          className="button pay-diagram__step"
          onClick={() => {
            if (!paid) pay();
            setPaid(!paid);
          }}
        >
          {paid ? 'Replay' : 'Next'}
        </button>
      </div>
    </div>
  );
}
