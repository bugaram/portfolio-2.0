import { GITHUB_USER } from '../config.mjs';
import { cached } from '../lib/cache.mjs';
import { json } from '../lib/http.mjs';
import { getGithubContributions } from '../services/contributions.mjs';
import { getGithubProfile, getGithubPinned, getGithubRepos, githubRepo } from '../services/github.mjs';

const ttl = 300000;

export async function githubContributions(req, res) {
  try {
    const calendar = await cached(`gh-contributions:${GITHUB_USER}`, ttl, getGithubContributions);
    return json(req, res, 200, calendar, 300, 900);
  } catch {
    return json(req, res, 502, { error: 'GitHub calendar unavailable' });
  }
}

export async function githubProfile(req, res) {
  const fallbackUrl = `https://github.com/${GITHUB_USER}`;
  const profile = await getGithubProfile().catch(() => ({
    login: GITHUB_USER, name: GITHUB_USER, avatarUrl: `${fallbackUrl}.png?size=240`, htmlUrl: fallbackUrl,
  }));
  return json(req, res, 200, profile, 300, 900);
}

export async function githubPinned(req, res) {
  const repos = await cached(`gh-pinned:${GITHUB_USER}`, ttl, getGithubPinned).catch(() => []);
  return json(req, res, 200, repos, 300, 900);
}

export async function githubRepos(req, res) {
  return json(req, res, 200, await cached(`gh-repos:${GITHUB_USER}`, ttl, getGithubRepos), 300, 900);
}

export async function githubDetail(req, res, url) {
  const slug = decodeURIComponent(url.pathname.slice('/api/github/repo/'.length));
  const match = /^([a-z0-9-]+)\/([a-z0-9_.-]+)$/i.exec(slug);
  if (!match || match[2] === '.' || match[2] === '..') return json(req, res, 400, { error: 'owner/repo required' });
  const [, owner, repo] = match;
  const data = await cached(`gh-repo:${owner}/${repo}`, ttl, () => githubRepo(owner, repo));
  if (!data) return json(req, res, 404, { error: 'Repository not found' });
  return json(req, res, 200, data, 300, 900);
}
