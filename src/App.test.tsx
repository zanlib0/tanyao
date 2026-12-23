import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { App } from './App';

test('the app names itself', () => {
  expect(renderToStaticMarkup(<App />)).toContain('<h1>Tanyao</h1>');
});
