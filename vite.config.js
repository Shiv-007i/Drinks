import { defineConfig } from 'vite';

export default defineConfig({
  // `npm run phone`: other devices reach the local backend through this server, at /db
  server: { proxy: { '/db': { target: 'http://127.0.0.1:54321', ws: true, rewrite: (p) => p.replace(/^\/db/, '') } } },
  build: { target: 'es2022', chunkSizeWarningLimit: 900, rolldownOptions: { input: ['index.html', 'admin.html'] } },
});
