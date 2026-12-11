import { json } from '../lib/http.mjs';
import { profile } from './profile.mjs';
import { state, nowPlaying, discord, lyrics } from './activity.mjs';
import { githubProfile, githubPinned, githubRepos, githubDetail, githubContributions } from './github.mjs';

const routes = new Map([
  ['/api/health', (req, res) => json(req, res, 200, { ok: true, service: 'portfolio-lite-api' })],
  ['/api/profile', profile],
  ['/api/state', state],
  ['/api/now-playing', nowPlaying],
  ['/api/discord', discord],
  ['/api/lyrics', lyrics],
  ['/api/github/profile', githubProfile],
  ['/api/github/contributions', githubContributions],
  ['/api/github/pinned', githubPinned],
  ['/api/github/repos', githubRepos],
]);

export function routeApi(req, res, url) {
  const handler = routes.get(url.pathname);
  if (handler) return handler(req, res, url);
  if (url.pathname.startsWith('/api/github/repo/')) return githubDetail(req, res, url);
  return json(req, res, 404, { error: 'API route not found' });
}
