/**
 * Development only: every tile and tile state, at /tanyao/tiles.html under
 * `npm run dev`. It is not an entry of the production build.
 */
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ALL_KINDS } from '../rules';
import { NamesOnHover } from '../tiles/names';
import { Tile } from '../tiles/Tile';
import '../styles/index.css';
import './gallery.css';

function Gallery() {
  const [namesOnHover, setNamesOnHover] = useState(false);
  const [presses, setPresses] = useState(0);
  const [selected, setSelected] = useState(false);

  return (
    <NamesOnHover value={namesOnHover}>
      <main className="gallery">
        <h1>Tiles</h1>
        <label>
          <input type="checkbox" checked={namesOnHover} onChange={(e) => setNamesOnHover(e.target.checked)} />{' '}
          Names on hover
        </label>

        <h2>All 34</h2>
        <section aria-label="All tiles" className="gallery__row">
          {ALL_KINDS.map((kind) => (
            <Tile key={kind} kind={kind} />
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
          />
          <Tile faceDown />
          <Tile kind="3p" sideways />
          <Tile faceDown sideways />
          <Tile kind="1s" selected />
          <Tile kind="1z" drawn />
        </section>
      </main>
    </NamesOnHover>
  );
}

createRoot(document.getElementById('root')!).render(<Gallery />);
