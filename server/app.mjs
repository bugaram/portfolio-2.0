import { routeApi } from './routes/index.mjs';
import { cors, json, setSecurityHeaders } from './lib/http.mjs';
import { serveStatic } from './lib/static.mjs';

export async function handleRequest(req, res) {
  setSecurityHeaders(res);
  try {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, cors);
      return res.end();
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(req, res, 405, { error: 'Method not allowed' });
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      await routeApi(req, res, url);
    } else {
      await serveStatic(req, res, url);
    }
  } catch (error) {
    const badRequest = error instanceof URIError || error instanceof TypeError;
    return json(req, res, badRequest ? 400 : 500, { error: badRequest ? 'Invalid request' : 'Request failed' });
  }
}
