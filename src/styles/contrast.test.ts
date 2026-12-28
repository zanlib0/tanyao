/** Text must meet WCAG AA against every surface it sits on. */
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const tokens = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8');

function luminance(name: string): number {
  const hex = new RegExp(`--${name}: #([0-9a-f]{6});`).exec(tokens)?.[1];
  if (!hex) throw new Error(`No hex colour token --${name}`);
  const [r, g, b] = [0, 2, 4].map((at) => {
    const c = parseInt(hex.slice(at, at + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

const pairs = [
  ...['ivory', 'mist', 'accent'].flatMap((text) =>
    ['cloth', 'cloth-lit', 'cloth-deep'].map((surface) => [text, surface] as const),
  ),
  ['ivory', 'tooltip'],
  ['ivory', 'warn'],
  ['ink', 'accent'],
] as const;

test.each(pairs)('%s on %s', (text, surface) => {
  expect(contrast(text, surface)).toBeGreaterThanOrEqual(4.5);
});
