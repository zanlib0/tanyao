import { useRef, useState } from 'react';
import {
  COUNTER_CHOICES,
  COUNTERS_EXAMPLE,
  DEALER_EXAMPLE,
  fuChoices,
  fuWin,
  hanChoices,
  hanRange,
  LIMITS,
  possibleHand,
  type FuPoints,
} from '../rules';
import { PaymentTable, PayStep } from './PaymentTable';
import { Choice } from './StepDiagram';
import { SEAT_NAMES } from './Wall';

const EXAMPLE: FuPoints = { ...DEALER_EXAMPLE, seat: 'south', won: 'self-draw' };
const WON = { 'self-draw': 'Tsumo', ron: 'Ron' } as const;

/** One of the numbers of a win. With no `options` it plays no part. */
export function NumberPick({
  label,
  options,
  chosen,
  onPick,
  name = String,
}: {
  label: string;
  options: readonly number[];
  chosen: number;
  onPick: (option: number) => void;
  name?: (option: number) => string;
}) {
  const none = options.length === 0;
  return (
    <label>
      {label}
      <select
        className="button"
        // Or the browser, going back to the page, puts an old choice here that the state knows nothing of.
        autoComplete="off"
        disabled={none}
        value={none ? '' : chosen}
        onChange={(event) => onPick(Number(event.target.value))}
      >
        {none && <option value="">Any</option>}
        {options.map((option) => (
          <option key={option} value={option}>
            {name(option)}
          </option>
        ))}
      </select>
    </label>
  );
}

export const hanName = (han: number) => (LIMITS.some((limit) => limit.han === han) ? hanRange(han) : String(han));

/** A win in Riichi: its share, then who pays how many, counters apart. It opens on an example, not yet paid. */
export function FuPaymentDiagram() {
  const [hand, setHand] = useState(EXAMPLE);
  const [counters, setCounters] = useState(COUNTERS_EXAMPLE);
  const [paid, setPaid] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  const change = (part: Partial<FuPoints>) => {
    setHand(possibleHand({ ...hand, ...part }));
    setPaid(false);
  };

  return (
    <div className="fu-pay" ref={root}>
      <div className="fu-pay__numbers">
        <NumberPick label="Fu" options={fuChoices(hand)} chosen={hand.fu} onPick={(fu) => change({ fu })} />
        <NumberPick
          label="Han"
          options={hanChoices(hand)}
          chosen={hand.han}
          onPick={(han) => change({ han })}
          name={hanName}
        />
        <NumberPick
          label="Counters"
          options={COUNTER_CHOICES}
          chosen={counters}
          onPick={(count) => {
            setCounters(count);
            setPaid(false);
          }}
        />
      </div>
      <div className="fu-pay__choices">
        <Choice
          label="Won by"
          names={WON}
          options={['self-draw', 'ron']}
          chosen={hand.won}
          onChoose={(won) => change({ won })}
        />
        <Choice
          label="Winner"
          names={SEAT_NAMES}
          options={['south', 'east']}
          chosen={hand.seat}
          onChoose={(seat) => change({ seat })}
        />
      </div>
      <div className="fu-pay__win">
        <PaymentTable win={fuWin(hand, counters)} paid={paid} />
        <PayStep root={root} paid={paid} onPaid={setPaid} />
      </div>
    </div>
  );
}
