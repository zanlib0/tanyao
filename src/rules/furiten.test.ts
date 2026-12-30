import { expect, test } from 'vitest';
import { discardedWait } from './furiten';

test('a discarded wait is found among other discards, whichever wait it is', () => {
  expect(discardedWait(['5s', '8s'], ['9m', '8s', '1p'])).toBe('8s');
  expect(discardedWait(['5s', '8s'], ['9m', '1p'])).toBeUndefined();
  expect(discardedWait(['5s', '8s'], [])).toBeUndefined();
});
