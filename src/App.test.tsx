import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { Router } from 'wouter';
import { App } from './App';
import { ROAD, WELCOME } from './screens/chapters';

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
    const page = renderToStaticMarkup(
      <Router ssrPath={path}>
        <Page next={null} onLeave={() => {}} />
      </Router>,
    );
    const words = page.replace(/<[^>]+>/g, '\n');
    expect(words.trim()).not.toBe('');
    // Straight quotes, three dots, a hyphen for a dash or in a range, and the terms that were replaced.
    expect(words).not.toMatch(/&quot;|&#x27;|\.\.\.|\s-\s|\d-\d|\n-|round wind|luck yaku/i);
  },
);
