import { defineConfig, loadEnv } from 'vite';

// A live build with missing or wrong keys would look fine but have no shop, so stop it here instead
function checkKeys(mode) {
  const { VITE_SUPABASE_URL: url = '', VITE_SUPABASE_KEY: key = '' } = loadEnv(mode, process.cwd());
  if (!/^https:\/\/[^/]+$/.test(url) || !key) throw new Error('Set VITE_SUPABASE_URL (https://....supabase.co, no slash at the end) and VITE_SUPABASE_KEY in Vercel, then redeploy. See GO-LIVE.md.');
  const role = key.startsWith('eyJ') && JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role;
  if (key.startsWith('sb_secret_') || role === 'service_role') throw new Error('VITE_SUPABASE_KEY is a secret key. Everyone could read it on the site. Use the publishable key, and replace the secret one in Supabase.');
}

export default defineConfig(({ mode }) => {
  const live = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  // On Vercel the site is a showcase: src/demo.js keeps everything in the visitor's browser and nothing is sent anywhere. Set SHOP=open there to turn preorders on.
  const showcase = !!process.env.VERCEL && process.env.SHOP !== 'open';
  if (process.env.VERCEL && !showcase) checkKeys(mode);
  return {
    define: { SHOWCASE: JSON.stringify(showcase) },
    // Link previews need the full address of the picture, which only the host knows
    plugins: [{ name: 'share-picture', transformIndexHtml: (_, { path }) => (live && path === '/index.html' ? [{ tag: 'meta', attrs: { property: 'og:image', content: `https://${live}/share.jpg` } }, { tag: 'meta', attrs: { property: 'og:url', content: `https://${live}/` } }] : []) }],
    // `npm run phone`: other devices reach the local backend through this server, at /db
    server: { proxy: { '/db': { target: 'http://127.0.0.1:54321', ws: true, rewrite: (p) => p.replace(/^\/db/, '') } } },
    build: { target: 'es2022', chunkSizeWarningLimit: 900, rolldownOptions: { input: ['index.html', 'admin.html'] } },
  };
});
