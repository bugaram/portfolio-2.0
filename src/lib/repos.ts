import type { Repo } from '../types';

/** Every language GitHub reported for the repository, largest share first.
 * Falls back to the primary language when the byte map is unavailable. */
export function repoLanguages(repo: Repo): string[] {
  const counted = Object.entries(repo.languages ?? {})
    .filter(([name, bytes]) => Boolean(name) && Number.isFinite(bytes))
    .sort((a, b) => b[1] - a[1])
    .map(([name]) => name);
  return counted.length ? counted : repo.language ? [repo.language] : [];
}
