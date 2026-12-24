import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { App } from './App';

test('the app opens on the level picker, with every level available', () => {
  const page = renderToStaticMarkup(<App />);
  expect(page).toContain('<h1>Tanyao</h1>');
  expect(page).not.toContain('Not yet available');
});
