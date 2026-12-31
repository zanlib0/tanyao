// Imported first so @layer ordering is declared before component CSS (e.g. tile.css).
import './styles/index.css';
import { StrictMode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { App } from './App';
// Bundled with the app (SIL Open Font Licence, see public/licences): no font requests elsewhere.
import '@fontsource/biz-udpgothic/latin-400.css';
import '@fontsource/biz-udpgothic/latin-700.css';

const root = document.getElementById('root');
if (!root) throw new Error('index.html has no #root element');

// Drawn before the page has finished loading, so that the browser, on a reload, finds the
// road long enough to put its scroll position back.
const app = createRoot(root);
flushSync(() =>
  app.render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
);
