import { GITHUB_TOKEN, GITHUB_USER } from "../config.mjs";
import { cached } from "../lib/cache.mjs";
import { fetchJson, fetchText } from "../lib/upstream.mjs";

async function githubJson(pathname) {
  const headers = { Accept: "application/vnd.github+json", ...(GITHUB_TOKEN ? { Authorization: `Bearer ${GITHUB_TOKEN}` } : {}) };
  return fetchJson(`https://api.github.com${pathname}`, { headers });
}

async function fetchGithubProfile() {
  if (!GITHUB_USER) return { login: "", name: "", avatarUrl: "", htmlUrl: "" };
  const user = await githubJson(`/users/${encodeURIComponent(GITHUB_USER)}`);
  return {
    login: user.login ?? GITHUB_USER,
    name: user.name || user.login || GITHUB_USER,
    avatarUrl: user.avatar_url ?? `https://github.com/${GITHUB_USER}.png?size=240`,
    htmlUrl: user.html_url ?? `https://github.com/${GITHUB_USER}`,
  };
}

export const getGithubProfile = () => cached(`gh-profile:${GITHUB_USER}`, 300000, fetchGithubProfile);

function githubLanguages(owner, repo) {
  return cached(`gh-languages:${owner.toLowerCase()}/${repo.toLowerCase()}`, 300000, () =>
    githubJson(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/languages`),
  ).catch(() => ({}));
}

function enrichGithubLanguages(repos) {
  // The portfolio displays six cards; keep the remaining list without extra requests.
  // Preserve primary language on failure rather than inventing byte counts.
  return Promise.all(repos.map(async (repo, index) => ({
    ...repo,
    languages: index < 6 ? await githubLanguages(repo.owner, repo.name) : {},
  })));
}

export async function getGithubPinned() {
  if (!GITHUB_USER || !GITHUB_TOKEN) return [];
  const query = `query($login:String!){user(login:$login){pinnedItems(first:6,types:REPOSITORY){nodes{...on Repository{name nameWithOwner description url stargazerCount pushedAt isPrivate primaryLanguage{name} owner{login}}}}}}`;
  const json = await fetchJson("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `Bearer ${GITHUB_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { login: GITHUB_USER } }),
  }).catch(() => null);
  const nodes = json?.data?.user?.pinnedItems?.nodes ?? [];
  return enrichGithubLanguages(nodes.filter((r) => r && !r.isPrivate).map((r) => ({
    name: r.name,
    fullName: r.nameWithOwner,
    owner: r.owner?.login ?? GITHUB_USER,
    description: r.description ?? "",
    url: r.url,
    stars: r.stargazerCount ?? 0,
    language: r.primaryLanguage?.name ?? null,
    updatedAt: r.pushedAt ?? null,
  })));
}

export async function getGithubRepos() {
  if (!GITHUB_USER) return [];
  const list = await githubJson(`/users/${GITHUB_USER}/repos?per_page=100&sort=pushed&type=owner`);
  return enrichGithubLanguages((Array.isArray(list) ? list : [])
    .filter((r) => !r.fork && !r.archived && !r.private)
    .slice(0, 24)
    .map((r) => ({
      name: r.name,
      fullName: r.full_name,
      owner: r.owner?.login ?? GITHUB_USER,
      description: r.description ?? "",
      url: r.html_url,
      stars: r.stargazers_count ?? 0,
      language: r.language ?? null,
      updatedAt: r.pushed_at ?? r.updated_at ?? null,
      fork: r.fork,
    })));
}

export async function githubRepo(owner, repo) {
  const meta = await githubJson(`/repos/${owner}/${repo}`).catch((err) => {
    if (err.status === 404) return null;
    throw err;
  });
  if (!meta || meta.private === true) return null;
  const isPublic = meta.visibility == null ? meta.private === false : meta.visibility === "public";
  if (!isPublic) return null;

  const headers = { ...(GITHUB_TOKEN ? { Authorization: `Bearer ${GITHUB_TOKEN}` } : {}) };
  const base = `https://api.github.com/repos/${owner}/${repo}`;
  const [languages, releases, readme, tree] = await Promise.all([
    githubLanguages(owner, repo),
    githubJson(`/repos/${owner}/${repo}/releases?per_page=5`).catch(() => []),
    fetchText(`${base}/readme`, { headers: { ...headers, Accept: "application/vnd.github.raw" } }).catch(() => ""),
    githubJson(`/repos/${owner}/${repo}/git/trees/${encodeURIComponent("HEAD")}?recursive=1`).catch(() => ({ tree: [] })),
  ]);
  const branch = meta.default_branch ?? "main";
  const treeList = Array.isArray(tree.tree) ? tree.tree.filter((t) => t && (t.type === "tree" || t.type === "blob")).slice(0, 400).map((t) => ({ path: t.path, type: t.type, size: t.size ?? null })) : [];
  return {
    name: meta.name, fullName: meta.full_name, owner: meta.owner?.login ?? owner, description: meta.description ?? "", url: meta.html_url, homepage: meta.homepage || null,
    stars: meta.stargazers_count ?? 0, forks: meta.forks_count ?? 0, watchers: meta.watchers_count ?? 0, language: meta.language ?? null, languages: languages ?? {},
    updatedAt: meta.pushed_at ?? meta.updated_at ?? null, defaultBranch: branch, license: meta.license?.spdx_id ?? null,
    releases: (Array.isArray(releases) ? releases : []).map((r) => ({ tag: r.tag_name, name: r.name ?? r.tag_name, url: r.html_url, publishedAt: r.published_at ?? null, prerelease: Boolean(r.prerelease) })),
    readme: String(readme ?? "").slice(0, 120000), tree: treeList, demo: meta.homepage || null,
  };
}
