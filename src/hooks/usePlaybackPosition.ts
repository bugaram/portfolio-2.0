import { useEffect, useRef, useState } from 'react';
import type { Track } from '../types';

export function usePlaybackPosition(track: Pick<Track, 'progressMs' | 'durationMs'> | null) {
  const [position, setPosition] = useState(track?.progressMs ?? 0);
  const clock = useRef({ at: performance.now(), position: 0, playing: false });
  useEffect(() => {
    clock.current = { at: performance.now(), position: track?.progressMs ?? 0, playing: !!track && track.durationMs > 0 };
    setPosition(track?.progressMs ?? 0);
  }, [track]);
  useEffect(() => {
    const timer = setInterval(() => {
      if (clock.current.playing) setPosition(clock.current.position + performance.now() - clock.current.at);
    }, 120);
    return () => clearInterval(timer);
  }, []);
  return track ? Math.min(track.durationMs, position) : 0;
}
