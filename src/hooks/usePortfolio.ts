import { useEffect, useState } from 'react';
import type { LiveState, Profile, Repo } from '../types';

export const fallbackProfile: Profile = {
  name: 'ygor', github: 'hidecry', avatarUrl: '/media/avatar.jpg',
  links: { github: 'https://github.com/hidecry', discord: '', spotify: '', instagram: '' },
  configured: { github: false, discord: false, spotify: false },
};

async function get<T>(route: string, signal: AbortSignal): Promise<T> {
  // Node and Vercel serve /api; Vite proxies it in development.
  const response = await fetch(`/api/${route}`, { signal });
  if (!response.ok) throw new Error('API indisponível');
  return response.json();
}

export function usePortfolio() {
  const [profile, setProfile] = useState(fallbackProfile);
  const [live, setLive] = useState<LiveState | null>(null);
  const [repos, setRepos] = useState<Repo[]>([]);
  const [connected, setConnected] = useState<boolean | null>(null);
  const [lyricsRetry, setLyricsRetry] = useState(0);
  const [lyrics, setLyrics] = useState<{ key: string; data: LiveState['lyrics']; loading: boolean; error: boolean }>({ key: '', data: null, loading: false, error: false });
  useEffect(() => {
    const controller = new AbortController();
    get<Profile>('profile', controller.signal).then(setProfile).catch(() => {});
    get<Repo[]>('github/pinned', controller.signal).then(async data => {
      if (!data.length) data = await get<Repo[]>('github/repos', controller.signal);
      if (!controller.signal.aborted) setRepos(data.slice(0, 6));
    }).catch(() => {});
    let busy = false;
    async function refresh() {
      if (busy || document.hidden) return;
      busy = true;
      try {
        const data = await get<LiveState>('state', controller.signal);
        if (!controller.signal.aborted) { setLive(data); setConnected(true); }
      } catch { if (!controller.signal.aborted) setConnected(false); }
      finally { busy = false; }
    }
    void refresh();
    const timer = window.setInterval(refresh, 5000);
    document.addEventListener('visibilitychange', refresh);
    return () => { controller.abort(); clearInterval(timer); document.removeEventListener('visibilitychange', refresh); };
  }, []);
  const track = live?.nowPlaying;
  const trackKey = track ? JSON.stringify([track.artist, track.track, track.album, track.durationMs, track.trackId]) : '';
  useEffect(() => {
    if (!trackKey) return;
    const [artist, title, album, duration, trackId] = JSON.parse(trackKey);
    const controller = new AbortController();
    setLyrics({ key: trackKey, data: null, loading: true, error: false });
    const params = new URLSearchParams({ artist, track: title, album, duration: String(duration / 1000) });
    if (trackId) params.set('trackId', trackId);
    get<LiveState['lyrics']>(`lyrics?${params}`, controller.signal)
      .then(data => { if (!controller.signal.aborted) setLyrics({ key: trackKey, data, loading: false, error: false }); })
      .catch(() => { if (!controller.signal.aborted) setLyrics({ key: trackKey, data: null, loading: false, error: true }); });
    return () => controller.abort();
  }, [trackKey, lyricsRetry]);
  const currentLyrics = lyrics.key === trackKey ? lyrics : null;
  return { profile, live: live ? { ...live, lyrics: currentLyrics?.data ?? null, lyricsLoading: !!trackKey && (!currentLyrics || currentLyrics.loading), lyricsError: currentLyrics?.error ?? false } : null, repos, connected, retryLyrics: () => setLyricsRetry(value => value + 1) };
}
