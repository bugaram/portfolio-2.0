import assert from 'node:assert/strict';
import http from 'node:http';

process.env.VERCEL = '1';
process.env.MUSIXMATCH_API_KEY = '';
const realFetch = globalThis.fetch;
let lyricCalls = 0;
globalThis.fetch = async input => {
  const url = new URL(input);
  if (url.hostname === 'lrclib.net') {
    lyricCalls++;
    if (lyricCalls <= 2) return Response.json(url.pathname.endsWith('/search') ? [] : {}, { status: url.pathname.endsWith('/search') ? 200 : 404 });
    return Response.json({ syncedLyrics: '[00:01.00]Available after retry', plainLyrics: null });
  }
  throw new Error(`Unexpected upstream: ${url.hostname}`);
};
const { handleRequest } = await import('../server.mjs?music-regression');
const server = http.createServer(handleRequest);
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;
try {
  const removed = await realFetch(base + '/api/lastfm');
  assert.equal(removed.status, 404, 'Removed integration must not expose an API route');
  console.log('PASS: removed integration returns 404');
  const path = '/api/lyrics?artist=Test&track=Retry';
  const empty = await realFetch(base + path);
  assert.equal(empty.headers.get('cache-control'), 'no-store', 'Unavailable lyrics must not be cached for a day');
  assert.equal((await empty.json()).lines.length, 0);
  const retry = await realFetch(base + path).then(r => r.json());
  assert.equal(retry.lines[0]?.text, 'Available after retry', 'An unavailable lyric lookup must be retryable');
  assert.equal(retry.lines[0].time, 1000);
  console.log('PASS: unavailable lyrics retry immediately and preserve millisecond timestamps');
} finally {
  globalThis.fetch = realFetch;
  await new Promise(resolve => server.close(resolve));
}
