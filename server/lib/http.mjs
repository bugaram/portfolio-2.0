import { createHash } from 'node:crypto';

export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,OPTIONS',
  'Access-Control-Allow-Headers': '*',
};

export function setSecurityHeaders(res) {
  res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https: http: data:; media-src 'self' https: http: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
}

export function json(req, res, status, body, maxAge = 0, stale = 0) {
  const payload = JSON.stringify(body);
  const tag = `"${createHash('sha256').update(payload).digest('base64url').slice(0, 24)}"`;
  const control = maxAge ? `public, max-age=${maxAge}${stale ? `, stale-while-revalidate=${stale}` : ''}` : 'no-store';
  const headers = { ETag: tag, 'Cache-Control': control };
  if (status === 200 && req.headers['if-none-match'] === tag) {
    res.writeHead(304, headers);
    return res.end();
  }
  res.writeHead(status, { ...headers, ...cors, 'Content-Type': 'application/json; charset=utf-8' });
  res.end(req.method === 'HEAD' ? undefined : payload);
}
