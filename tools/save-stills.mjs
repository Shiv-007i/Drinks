// Re-renders public/cans/*.webp from the 3D can after a label change:
//   run this with node, then open http://localhost:5180/tools/still-cans.html
import http from 'node:http'; import fs from 'node:fs';
http.createServer((q, s) => { s.setHeader('access-control-allow-origin', '*'); s.setHeader('access-control-allow-headers', '*'); const n = q.url.slice(1); if (q.method !== 'POST' || !/^[a-z-]+\.webp$/.test(n)) return s.end(); const c = []; q.on('data', (d) => c.push(d)).on('end', () => { fs.writeFileSync('public/cans/' + n, Buffer.concat(c)); s.end('ok'); }); }).listen(5190, '127.0.0.1');
