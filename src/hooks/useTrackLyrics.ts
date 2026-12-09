import { useEffect, useState } from 'react';
import { getLyrics } from '../lib/api';
import type { LiveState, Track } from '../types';

interface LyricsResult {
  key: string;
  data: LiveState['lyrics'];
  loading: boolean;
  error: boolean;
}

export function useTrackLyrics(track: Track | null) {
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState<LyricsResult | null>(null);
  const { artist = '', track: title = '', album = '', durationMs = 0, trackId = null } = track ?? {};
  const key = track ? JSON.stringify([artist, title, album, durationMs, trackId]) : '';

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    const { signal } = controller;
    setResult({ key, data: null, loading: true, error: false });
    getLyrics({ artist, track: title, album, durationMs, trackId }, signal)
      .then(data => {
        if (!signal.aborted) setResult({ key, data, loading: false, error: false });
      })
      .catch(() => {
        if (!signal.aborted) setResult({ key, data: null, loading: false, error: true });
      });
    return () => controller.abort();
  }, [key, artist, title, album, durationMs, trackId, retry]);

  const current = result?.key === key ? result : null;
  return {
    lyrics: current?.data ?? null,
    lyricsLoading: !!key && (!current || current.loading),
    lyricsError: current?.error ?? false,
    retryLyrics: () => setRetry(value => value + 1),
  };
}
