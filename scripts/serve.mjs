// Shows dist/ at http://localhost:4173
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.ics': 'text/calendar', '.woff2': 'font/woff2' };
http.createServer((req, res) => {
  let p = path.normalize(path.join(dist, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (p.startsWith(dist) && fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  if (!p.startsWith(dist) || !fs.existsSync(p)) { res.writeHead(404).end('Not found'); return; }
  res.writeHead(200, { 'content-type': types[path.extname(p)] ?? 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
}).listen(4173, '127.0.0.1', () => console.log('Open http://localhost:4173'));
