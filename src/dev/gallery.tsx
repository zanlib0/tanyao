/**
 * Development only: every tile and tile state, at /tanyao/tiles.html under
 * `npm run dev`. It is not an entry of the production build.
 */
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ALL_KINDS } from '../rules';
import { Tile } from '../tiles/Tile';
import '../styles/index.css';
import './gallery.css';

function Gallery() {
  const [showName, setShowName] = useState(false);
  const [presses, setPresses] = useState(0);
  const [selected, setSelected] = useState(false);

  return (
    <main className="gallery">
      <h1>Tiles</h1>
      <label>
        <input type="checkbox" checked={showName} onChange={(e) => setShowName(e.target.checked)} />{' '}
        Show all names
      </label>

      <h2>All 34</h2>
      <section aria-label="All tiles" className="gallery__row">
        {ALL_KINDS.map((kind) => (
          <Tile key={kind} kind={kind} showName={showName} />
        ))}
      </section>

      <h2>States</h2>
      <p>
        Pressed <output aria-label="Presses">{presses}</output> times
      </p>
      <section aria-label="States" className="gallery__row">
        <Tile
          kind="7m"
          selected={selected}
          onPress={() => {
            setPresses((n) => n + 1);
            setSelected((s) => !s);
          }}
          showName={showName}
        />
        <Tile faceDown showName={showName} />
        <Tile kind="3p" sideways showName={showName} />
        <Tile faceDown sideways showName={showName} />
        <Tile kind="1s" selected showName={showName} />
        <Tile kind="1z" drawn showName={showName} />
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<Gallery />);
