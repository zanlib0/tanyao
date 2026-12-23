import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { ALL_KINDS, tileName } from '../rules';
import { tileArt } from './art';
import { Tile } from './Tile';

test('every kind has its own art', () => {
  expect(new Set(ALL_KINDS.map(tileArt)).size).toBe(34);
});

test('a face is labelled with its name', () => {
  for (const kind of ALL_KINDS) {
    expect(renderToStaticMarkup(<Tile kind={kind} />)).toContain(`aria-label="${tileName(kind)}"`);
  }
});

test('a face-down tile gives nothing away', () => {
  const html = renderToStaticMarkup(<Tile kind="7z" faceDown showName />);
  expect(html).toContain('aria-label="face-down tile"');
  expect(html).not.toContain('chun');
  expect(html).not.toContain('<img');
});

test('is a button only when it can be pressed', () => {
  expect(renderToStaticMarkup(<Tile kind="1m" />)).toContain('role="img"');
  expect(renderToStaticMarkup(<Tile kind="1m" onPress={() => {}} />)).toContain('<button');
});
