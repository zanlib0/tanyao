/**
 * Development only: the picture that links to the app show, at /preview-card.html
 * under `npm run dev`, in a window of 1200×630. The committed copy is
 * public/preview-card.png; the README says how to make it again.
 */
import '../styles/index.css';
import { createRoot } from 'react-dom/client';
import { parseTiles } from '../rules';
import { Tile } from '../tiles/Tile';
import './previewCard.css';
import { PREVIEW_CARD_ROWS } from './previewCardHand';

createRoot(document.getElementById('root')!).render(
  <main className="preview-card">
    {PREVIEW_CARD_ROWS.map((row) => (
      <div key={row.join()} className="preview-card__row">
        {row.map((group) => (
          <span key={group} className="group">
            {parseTiles(group).map((kind, i) => (
              <Tile key={i} kind={kind} picture />
            ))}
          </span>
        ))}
      </div>
    ))}
  </main>,
);
