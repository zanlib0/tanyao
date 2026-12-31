import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from 'vitest';

const ROOT = resolve(import.meta.dirname, '..');
const SITE = 'https://tanyao.zanlib.dev';
const TITLE = 'Tanyao: a riichi mahjong trainer';
const DESCRIPTION = 'Learn to play riichi mahjong with a real set, from your first tile to a whole game.';

function readMetaTags(html: string): Map<string, string[]> {
  const tags = new Map<string, string[]>();
  for (const match of html.matchAll(/<meta\b([^>]*?)\/?\s*>/gi)) {
    const attrs = match[1]!;
    const key = /\b(?:property|name)="([^"]+)"/i.exec(attrs)?.[1];
    const content = /\bcontent="([^"]*)"/i.exec(attrs)?.[1];
    if (!key || content === undefined) continue;
    const list = tags.get(key) ?? [];
    list.push(content);
    tags.set(key, list);
  }
  return tags;
}

test('public/_redirects carries the Netlify SPA fallback rule', () => {
  const rules = readFileSync(resolve(ROOT, 'public/_redirects'), 'utf8');
  expect(rules).toMatch(/^\/\*\s+\/index\.html\s+200$/m);
});

test('index.html has Open Graph and Twitter preview-card meta tags matching public/preview-card.png', () => {
  const html = readFileSync(resolve(ROOT, 'index.html'), 'utf8');
  const tags = readMetaTags(html);
  const tag = (key: string) => {
    const values = tags.get(key) ?? [];
    expect(values, key).toHaveLength(1);
    return values[0]!;
  };

  expect(tag('og:type')).toBe('website');
  expect(tag('twitter:card')).toBe('summary_large_image');
  for (const prefix of ['og', 'twitter']) {
    expect(tag(`${prefix}:title`)).toBe(TITLE);
    expect(tag(`${prefix}:description`)).toBe(DESCRIPTION);
    expect(tag(`${prefix}:image:alt`)).toContain('All Simples');
  }
  expect(tags.has('og:url')).toBe(false);

  const address = tag('og:image');
  expect(address).toBe(`${SITE}/preview-card.png`);
  expect(tag('twitter:image')).toBe(address);
  expect(tag('og:image:type')).toBe('image/png');

  // A PNG's width and height open its first chunk (IHDR).
  const bytes = readFileSync(resolve(ROOT, 'public/preview-card.png'));
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 630]);
  expect([tag('og:image:width'), tag('og:image:height')]).toEqual(['1200', '630']);
});
