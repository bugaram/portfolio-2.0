import { useEffect, useState } from 'react';
import { getFeaturedRepos, getProfile } from '../lib/api';
import type { Profile, Repo } from '../types';
import { useLiveState } from './useLiveState';
import { useTrackLyrics } from './useTrackLyrics';

const fallbackProfile: Profile = {
  name: 'ygor', github: 'hidecry', avatarUrl: '/media/avatar.jpg',
  links: { github: 'https://github.com/hidecry', discord: '', spotify: '', instagram: '' },
  discordServer: 'https://discord.gg/eWmTdV94Dp',
  configured: { github: false, discord: false, spotify: false },
};

export function usePortfolio() {
  const [profile, setProfile] = useState(fallbackProfile);
  const [repos, setRepos] = useState<Repo[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    getProfile(signal).then(data => {
      if (!signal.aborted) setProfile(data);
    }).catch(() => {});
    getFeaturedRepos(signal).then(data => {
      if (!signal.aborted) setRepos(data);
    }).catch(() => {});
    return () => controller.abort();
  }, []);

  const { live, connected } = useLiveState();
  const { retryLyrics, ...lyricsState } = useTrackLyrics(live?.nowPlaying ?? null);
  return { profile, live: live ? { ...live, ...lyricsState } : null, repos, connected, retryLyrics };
}
