import type { LiveState, Profile, Repo, Track } from '../types';

async function getJson<T>(route: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(`/api/${route}`, { signal });
  if (!response.ok) throw new Error('API indisponível');
  return response.json();
}

export function getProfile(signal: AbortSignal) {
  return getJson<Profile>('profile', signal);
}

export async function getFeaturedRepos(signal: AbortSignal): Promise<Repo[]> {
  const pinned = await getJson<Repo[]>('github/pinned', signal);
  const repos = pinned.length ? pinned : await getJson<Repo[]>('github/repos', signal);
  return repos.slice(0, 6);
}

export function getLiveState(signal: AbortSignal) {
  return getJson<LiveState>('state', signal);
}

type LyricsTrack = Pick<Track, 'artist' | 'track' | 'album' | 'durationMs' | 'trackId'>;

export function getLyrics(track: LyricsTrack, signal: AbortSignal) {
  const params = new URLSearchParams({
    artist: track.artist,
    track: track.track,
    album: track.album,
    duration: String(track.durationMs / 1000),
  });
  if (track.trackId) params.set('trackId', track.trackId);
  return getJson<LiveState['lyrics']>(`lyrics?${params}`, signal);
}
