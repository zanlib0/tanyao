import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { Router } from 'wouter';
import { App } from './App';

test('the app opens on the road, with all four levels', () => {
  const page = renderToStaticMarkup(
    <Router ssrPath="/">
      <App />
    </Router>,
  );
  expect(page).toContain('<h1>Tanyao</h1>');
  expect(page.match(/class="stop level"/g)).toHaveLength(4);
});
