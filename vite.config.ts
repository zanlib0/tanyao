import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/** The dev server would serve tiles.html, the gallery, at /tiles. That is the app's page. */
const tilesPage: Plugin = {
  name: 'tiles-page',
  configureServer(server) {
    server.middlewares.use((request, _response, next) => {
      request.url = request.url?.replace(/^\/tiles\/?(?=\?|$)/, '/index.html');
      next();
    });
  },
};

export default defineConfig({
  plugins: [react(), tilesPage],
  server: { port: 5173 },
  preview: { port: 4173 },
});
