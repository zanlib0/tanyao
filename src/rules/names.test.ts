import { expect, test } from 'vitest';
import { getLevel } from './levels';
import { opponentName, tileName } from './names';
import { ALL_KINDS, opponentSeats } from './tiles';

test('all 34 tiles are named as in section 6 of the requirements', () => {
  expect(Object.fromEntries(ALL_KINDS.map((kind) => [kind, tileName(kind)]))).toEqual({
    '1m': '(1) ii-man',
    '2m': '(2) ryan-man',
    '3m': '(3) san-man',
    '4m': '(4) suu-man',
    '5m': '(5) uu-man',
    '6m': '(6) roo-man',
    '7m': '(7) chii-man',
    '8m': '(8) paa-man',
    '9m': '(9) kyuu-man',
    '1p': '(1) ii-pin',
    '2p': '(2) ryan-pin',
    '3p': '(3) san-pin',
    '4p': '(4) suu-pin',
    '5p': '(5) uu-pin',
    '6p': '(6) roo-pin',
    '7p': '(7) chii-pin',
    '8p': '(8) paa-pin',
    '9p': '(9) kyuu-pin',
    '1s': '(1) ii-sou',
    '2s': '(2) ryan-sou',
    '3s': '(3) san-sou',
    '4s': '(4) suu-sou',
    '5s': '(5) uu-sou',
    '6s': '(6) roo-sou',
    '7s': '(7) chii-sou',
    '8s': '(8) paa-sou',
    '9s': '(9) kyuu-sou',
    '1z': '(East) ton',
    '2z': '(South) nan',
    '3z': '(West) shaa',
    '4z': '(North) pei',
    '5z': '(White) haku',
    '6z': '(Green) hatsu',
    '7z': '(Red) chun',
  });
});

test('opponents are named by position where there are no winds, otherwise by seat', () => {
  const names = (level: 'family' | 'riichi') =>
    opponentSeats('east').map((seat) => opponentName(getLevel(level), 'east', seat).name);
  expect(names('family')).toEqual(['Right', 'Across', 'Left']);
  expect(names('riichi')).toEqual(['South', 'West', 'North']);
});
