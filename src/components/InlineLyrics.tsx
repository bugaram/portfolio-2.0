import { IconMusic as MusicNotes } from '@tabler/icons-react';
import type { Lang, LiveState } from '../types';
import { usePlaybackPosition } from '../hooks/usePlaybackPosition';

export default function InlineLyrics({ live, lang }: { live: LiveState; lang: Lang }) {
  const track = live.nowPlaying?.isPlaying ? live.nowPlaying : null;
  const elapsed = usePlaybackPosition(track);
  const lines = live.lyrics?.lines ?? [];
  let active = -1;
  if (live.lyrics?.synced) lines.forEach((line, index) => { if (line.time !== null && line.time <= elapsed + 250) active = index; });
  const current = lines[Math.max(0, active)];
  const next = live.lyrics?.synced ? lines[active + 1] : null;
  return <section className="interests-panel inline-lyrics panel" aria-label={lang === 'pt' ? 'Trecho da letra' : 'Lyrics excerpt'}>
    <MusicNotes size={18} aria-hidden="true" /><div>{current ? <><p className="inline-verse">{current.text}</p>{next && next !== current && <p className="inline-next">{next.text}</p>}</> : <p className="inline-verse">{live.lyricsLoading ? (lang === 'pt' ? 'Buscando letra…' : 'Finding lyrics…') : (lang === 'pt' ? 'Letra indisponível para esta faixa.' : 'Lyrics unavailable for this track.')}</p>}</div>
  </section>;
}
