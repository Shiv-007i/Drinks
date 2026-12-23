// Takes frames from tools/ad.html and pipes them straight into ffmpeg: node tools/ad-save.mjs <folder>
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process';
const dir = process.argv[2] || 'dist'; let ff, next = 0;
const start = () => spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '60', '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', path.join(dir, 'picture.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
http.createServer((q, s) => {
  s.setHeader('access-control-allow-origin', 'http://localhost:5180'); s.setHeader('access-control-allow-headers', '*'); if (q.method !== 'POST') return s.end();
  const parts = []; q.on('data', (d) => parts.push(d)).on('end', async () => {
    const body = Buffer.concat(parts), frame = /^\/frame-(\d+)$/.exec(q.url);
    if (q.url === '/sheet.jpg') fs.writeFileSync(path.join(dir, 'sheet.jpg'), body);
    else if (frame) { if (!ff) { ff = start(); next = +frame[1]; } if (+frame[1] !== next++) { s.statusCode = 409; return s.end(); } if (!ff.stdin.write(body)) await new Promise((r) => ff.stdin.once('drain', r)); }
    else if (q.url === '/end' && ff) { const p = ff; ff = null; p.stdin.end(); await new Promise((r) => p.on('close', r)); }
    s.end('ok');
  });
}).listen(5191, '127.0.0.1');
