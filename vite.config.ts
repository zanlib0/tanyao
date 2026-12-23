import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The site is served from a sub-path (GitHub Pages style). Dev and preview use it
// too, so a path that only works from the root fails locally and in the e2e tests.
export default defineConfig({
  base: '/tanyao/',
  plugins: [react()],
  server: { port: 5173 },
  preview: { port: 4173 },
});
