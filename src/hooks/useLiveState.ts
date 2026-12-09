import { useEffect, useState } from 'react';
import { getLiveState } from '../lib/api';
import type { LiveState } from '../types';

export function useLiveState() {
  const [live, setLive] = useState<LiveState | null>(null);
  const [connected, setConnected] = useState<boolean | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let busy = false;

    async function refresh() {
      if (busy || document.hidden) return;
      busy = true;
      try {
        const data = await getLiveState(controller.signal);
        if (!controller.signal.aborted) {
          setLive(data);
          setConnected(true);
        }
      } catch {
        if (!controller.signal.aborted) setConnected(false);
      } finally {
        busy = false;
      }
    }

    void refresh();
    const timer = window.setInterval(refresh, 5000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  return { live, connected };
}
