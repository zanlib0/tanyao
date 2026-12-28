import { expect, test } from 'vitest';
import { roundFromUrl, urlFor } from './session';

const read = (search: string) => roundFromUrl({ pathname: '/', search })!;

test.each(['123', '0', '-5', '1e3', '9007199254740991', '1e21', '9007199254740993', 'abc', '', '1.5'])(
  'a seed of "%s" is written so as to read back as itself',
  (seed) => {
    const round = read(`?level=baby&seed=${seed}`);
    const written = urlFor({ ...round, hand: 0 });
    expect(read(written.slice(1)).seed).toBe(round.seed);
  },
);

test.each(['', '&seed=', '&seed=abc', '&seed=1.5', '&seed=1e21'])(
  'moves with "%s" for a seed belong to no hand, and are dropped',
  (seed) => {
    expect(read(`?level=family&moves=ddd${seed}`).moves).toBe('');
  },
);

test('moves with a seed are kept', () => {
  expect(read('?level=family&seed=5&moves=ddd')).toEqual({ level: 'family', seed: 5, moves: 'ddd' });
});
