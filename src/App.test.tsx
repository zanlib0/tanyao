import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { Router } from 'wouter';
import { App } from './App';
import { chapterAt, ROAD, WELCOME } from './screens/chapters';

const renderPage = (path: string, Page: (typeof WELCOME)['Page']) =>
  renderToStaticMarkup(
    <Router ssrPath={path}>
      <Page next={null} onLeave={() => {}} />
    </Router>,
  );

const mainMarkup = (html: string) => /<main\b[^>]*>([\s\S]*?)<\/main>/.exec(html)?.[1] ?? html;

const plainText = (html: string) => mainMarkup(html).replace(/<[^>]+>/g, '\n');

test('the app opens on the road, with all four levels', () => {
  const page = renderToStaticMarkup(
    <Router ssrPath="/">
      <App />
    </Router>,
  );
  expect(page).toContain('<h1>Tanyao</h1>');
  expect(page.match(/class="stop level"/g)).toHaveLength(4);
});

test.each([WELCOME, ...ROAD.flatMap(({ chapters, extras }) => [...chapters, ...extras])].map(({ paths, Page }) => [paths[0], Page] as const))(
  'the words of %s keep to one punctuation and one set of terms',
  (path, Page) => {
    const words = renderPage(path, Page).replace(/<[^>]+>/g, '\n');
    expect(words.trim()).not.toBe('');
    // Punctuation that is not on a keyboard, a hyphen for a dash, and the terms that were replaced.
    expect(words).not.toMatch(/[‘’“”…–—]|\s-\s|\n-|round wind|luck yaku|closed wait|\bmelds?\b/i);
  },
);

test.each([
  {
    level: 'Baby',
    paths: ['/basics', '/efficiency', '/baby'],
    forbidden: /\b(pon|chii|kan|kans|dora|uradora|furiten|dragons?|winds?|fu)\b/i,
  },
  {
    level: 'Junior',
    paths: ['/junior', '/dora', '/junior/yaku'],
    forbidden: /\b(kan|kans|furiten|winds?|fu)\b/i,
  },
  {
    level: 'Family',
    paths: ['/family', '/family/yaku'],
    forbidden: /\b(winds?|fu|seat|round|added|open kan|kan dora)\b/i,
  },
])('nothing in the $level chapter speaks of later-level rules', ({ paths, forbidden }) => {
  for (const path of paths) {
    const chapter = chapterAt(path);
    expect(chapter, path).toBeDefined();
    const html = renderPage(path, chapter!.Page);
    // Text only: a tile's name can be "chii" or "nan".
    expect(plainText(html), path).not.toMatch(forbidden);
    if (path.startsWith('/family')) {
      expect(mainMarkup(html), path).not.toMatch(/aria-label="[^"]*\b(ton|nan|shaa|pei)\b/);
    }
  }
});
