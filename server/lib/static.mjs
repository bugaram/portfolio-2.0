import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { DIST } from '../config.mjs';
import { json } from './http.mjs';

const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.md': 'text/markdown; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.avif': 'image/avif', '.ico': 'image/x-icon',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mp3': 'audio/mpeg', '.wav': 'audio/wav',
  '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.flac': 'audio/flac', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
};

function byteRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2])) return null;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  return Number.isSafeInteger(start) && start >= 0 && start < size && end >= start ? { start, end } : null;
}

// Serve built assets and media; only extensionless page paths fall back to the SPA.
export async function serveStatic(req, res, url) {
  const pathname = decodeURIComponent(url.pathname);
  if (pathname.split(/[/\\]/).some(segment => segment.startsWith('.'))) {
    return json(req, res, 404, { error: 'File not found' });
  }
  let file = path.resolve(DIST, `.${pathname === '/' ? '/index.html' : pathname}`);
  if (!file.startsWith(DIST + path.sep)) return json(req, res, 403, { error: 'Forbidden' });
  let info = await stat(file).catch(() => null);
  if (!info?.isFile() && !path.extname(file)) {
    file = path.join(DIST, 'index.html');
    info = await stat(file).catch(() => null);
  }
  if (!info?.isFile()) return json(req, res, 404, { error: 'File not found' });
  const size = info.size;
  const headers = {
    'Content-Type': mime[path.extname(file)] ?? 'application/octet-stream',
    'Cache-Control': /\.[\w-]{8,}\.(js|css|webp|png|svg|woff2?)$/.test(file) ? 'public, max-age=31536000, immutable' : 'no-cache',
    'Accept-Ranges': 'bytes',
    'Content-Length': size,
  };
  let range;
  if (req.headers.range) {
    range = byteRange(req.headers.range, size);
    if (!range) {
      res.writeHead(416, { 'Content-Range': `bytes */${size}` });
      return res.end();
    }
    headers['Content-Range'] = `bytes ${range.start}-${range.end}/${size}`;
    headers['Content-Length'] = range.end - range.start + 1;
  }
  res.writeHead(range ? 206 : 200, headers);
  if (req.method === 'HEAD') return res.end();
  const stream = createReadStream(file, range);
  res.once('close', () => stream.destroy());
  stream.on('error', () => res.destroy()).pipe(res);
}
