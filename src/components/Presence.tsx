import { useEffect, useMemo, useRef, useState } from 'react';
import { IconArrowDown as ArrowDown, IconArrowUpRight as ArrowUpRight, IconRefresh as ArrowsClockwise, IconMusic as MusicNotes, IconX as X } from '@tabler/icons-react';
import type { Lang, LiveState, Profile } from '../types';
import { Brand } from './Icons';
import { usePlaybackPosition } from '../hooks/usePlaybackPosition';
import { safeUrl } from '../lib/urls';

function format(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function discordStatus(status: string | undefined, connected: boolean | null, pt: boolean) {
  if (connected === null) return pt ? 'Conectando…' : 'Connecting…';
  const labels: Record<string, string> = { online: 'Online', idle: pt ? 'Ausente' : 'Idle', dnd: pt ? 'Não perturbe' : 'Do not disturb', offline: 'Offline' };
  return (connected && status && labels[status]) || (pt ? 'Presença indisponível' : 'Presence unavailable');
}

export default function Presence({ profile, live, connected, lang, retryLyrics }: {
  profile: Profile; live: LiveState | null; connected: boolean | null; lang: Lang;
  retryLyrics: () => void;
}) {
  const pt = lang === 'pt';
  const track = connected && live?.nowPlaying?.isPlaying ? live.nowPlaying : null;
  const discord = connected ? live?.discord : undefined;
  const activity = !track ? discord?.activities?.find(item => item.type !== 4 && item.name !== 'Spotify') : undefined;
  const activityClock = useMemo(() => {
    const start = activity?.timestamps?.start;
    const end = activity?.timestamps?.end;
    return start && end && end > start ? { progressMs: Math.max(0, Date.now() - start), durationMs: end - start } : null;
  }, [activity]);
  const position = usePlaybackPosition(track || activityClock);
  const [opened, setOpened] = useState(false);
  const [follow, setFollow] = useState(true);
  const dialog = useRef<HTMLDialogElement>(null);
  const lyricScroll = useRef<HTMLDivElement>(null);
  const currentVerse = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (!opened) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [opened]);

  const duration = track?.durationMs ?? activityClock?.durationMs ?? 0;
  const elapsed = duration ? Math.min(duration, position) : 0;
  const progress = duration ? Math.min(100, elapsed / duration * 100) : 0;
  const status = discordStatus(discord?.status, connected, pt);
  const artwork = safeUrl(track ? track.artUrl : activity?.imageUrl || discord?.avatarUrl, true);
  const smallArtwork = safeUrl(activity?.smallImageUrl, true);
  const brand = track ? 'spotify' : activity?.name.toLowerCase() === 'youtube' ? 'youtube' : 'discord';
  const activityVerb = activity?.type === 3 ? (pt ? 'Assistindo' : 'Watching') : activity?.type === 2 ? (pt ? 'Ouvindo' : 'Listening to') : activity?.type === 1 ? (pt ? 'Transmitindo' : 'Streaming') : (pt ? 'Jogando' : 'Playing');
  const activityLinks = activity?.buttons?.flatMap((label, index) => {
    const url = safeUrl(activity.buttonUrls?.[index], true);
    return url ? [{ label, url }] : [];
  }) ?? [];
  const trackUrl = safeUrl(track?.url, true);
  const title = track?.track || activity?.details || activity?.name || discord?.displayName || discord?.username || profile.name;
  const lines = live?.lyrics?.lines ?? [];
  const hasLyrics = !!track && !live?.lyricsLoading && !live?.lyricsError && lines.some(line => line.text.trim());
  useEffect(() => {
    if (!hasLyrics && dialog.current?.open) dialog.current.close();
  }, [hasLyrics]);
  const timed = !!track && !!live?.lyrics?.synced && duration > 0;
  let currentLine = -1;
  if (timed) lines.forEach((line, i) => { if (line.time !== null && line.time <= elapsed + 250) currentLine = i; });

  useEffect(() => {
    if (!opened || !follow) return;
    let frame = 0;
    const centerVerse = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => {
      const container = lyricScroll.current;
      const verse = currentVerse.current;
      if (!container) return;
      const top = verse ? container.scrollTop + verse.getBoundingClientRect().top - container.getBoundingClientRect().top - container.clientHeight * .42 + verse.clientHeight / 2 : 0;
      container.scrollTo({ top: Math.max(0, top), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }); };
    centerVerse();
    const observer = new ResizeObserver(centerVerse);
    if (lyricScroll.current) observer.observe(lyricScroll.current);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); };
  }, [currentLine, opened, follow, lines]);

  function openLyrics() {
    if (!hasLyrics) return;
    setFollow(true); setOpened(true); dialog.current?.showModal();
  }
  const Art = hasLyrics ? 'button' : 'span';

  return <>
    <div className="presence">
      <section className="presence-card" data-mode={track ? 'music' : activity ? 'activity' : 'discord'} aria-label={track ? `${track.source} · ${track.track}` : `${activity?.name || 'Discord'} · ${title}`}>
        {track ? <Art className="presence-art" onClick={hasLyrics ? openLyrics : undefined} aria-label={hasLyrics ? (pt ? 'Ver a letra' : 'See lyrics') : undefined}><MusicNotes size={26} />{artwork && <img src={artwork} alt="" onError={event => { event.currentTarget.hidden = true; }} />}</Art> : <span className="presence-art">{artwork ? <img src={artwork} alt="" /> : <Brand name="discord" size={26} />}{smallArtwork && <span className="presence-badge"><img src={smallArtwork} alt={activity?.smallText || ''} /></span>}</span>}
        <div className="presence-info">
          <div className="presence-source"><Brand name={brand} size={12} /><span>{track ? (pt ? 'Ouvindo no Spotify' : 'Listening to Spotify') : activity ? `${activityVerb} ${activity.name}` : 'Discord'}</span></div>
          {hasLyrics ? <button className="presence-title" onClick={openLyrics}>{title}</button> : <span className="presence-title">{title}</span>}
          <p className="presence-meta">{track ? track.artist : activity ? activity.state || status : status}</p>
          {activityLinks.length > 0 && <div className="activity-links">{activityLinks.map(({ label, url }) => <a key={label} href={url} target="_blank" rel="noreferrer">{label}<ArrowUpRight size={11} /></a>)}</div>}
        </div>
        {(track || activity) && duration > 0 && <div className="playback-line"><time>{format(elapsed)}</time><div className="presence-progress" role="progressbar" aria-label={pt ? 'Progresso da atividade' : 'Activity progress'} aria-valuemin={0} aria-valuemax={duration} aria-valuenow={Math.round(elapsed)}><span style={{ width: `${progress}%` }} /></div><time>{format(duration)}</time></div>}
      </section>
    </div>

    <dialog ref={dialog} className="music-dialog lyrics-dialog" aria-label={pt ? 'Letra da música' : 'Song lyrics'} onClose={() => setOpened(false)} onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="music-dialog-shell">
        <header className="music-dialog-header"><div><span className="music-eyebrow">{pt ? 'Letra da música' : 'Song lyrics'}</span><h2>{track?.track || (pt ? 'Nenhuma música tocando' : 'No music playing')}</h2>{track && <p>{track.artist}</p>}{trackUrl && <a href={trackUrl} target="_blank" rel="noreferrer">{pt ? 'Abrir no Spotify' : 'Open in Spotify'} <ArrowUpRight size={12} /></a>}</div><button className="icon-button" aria-label={pt ? 'Fechar letra' : 'Close lyrics'} onClick={() => dialog.current?.close()} autoFocus><X size={20} /></button></header>

        <div className="lyrics-panel">
          <div className="lyrics-meta"><span>{live?.lyricsLoading ? (pt ? 'Buscando letra…' : 'Finding lyrics…') : lines.length ? `${timed ? (pt ? 'Sincronizada' : 'Synced') : (pt ? 'Letra completa' : 'Full lyrics')}${live?.lyrics?.provider ? ` · ${live.lyrics.provider}` : ''}` : pt ? 'Letra' : 'Lyrics'}</span>{timed && <span>{format(elapsed)} / {format(duration)}</span>}</div>
          <div ref={lyricScroll} className={`music-lyrics ${timed ? 'is-synced' : ''}`} tabIndex={0} aria-label={pt ? 'Letra da música' : 'Song lyrics'} onWheel={() => setFollow(false)} onTouchMove={() => setFollow(false)} onKeyDown={event => { if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) setFollow(false); }}>
            {lines.length ? lines.map((line, i) => <p ref={i === currentLine ? currentVerse : undefined} key={`${i}-${line.time}`} className={i === currentLine ? 'current' : ''} aria-current={i === currentLine ? 'true' : undefined}>{line.text}</p>) : <div className="music-empty" role="status"><MusicNotes size={30} /><p>{!track ? (pt ? 'Nenhuma música tocando agora.' : 'No music playing right now.') : live?.lyricsLoading ? (pt ? 'Buscando a letra desta faixa…' : 'Finding lyrics for this track…') : live?.lyricsError ? (pt ? 'Não foi possível carregar a letra.' : 'Could not load lyrics.') : (pt ? 'Ainda não encontramos a letra desta faixa.' : 'Lyrics are not available for this track yet.')}</p>{track && !live?.lyricsLoading && <button className="text-button" onClick={retryLyrics}><ArrowsClockwise size={14} />{pt ? 'Tentar novamente' : 'Try again'}</button>}</div>}
          </div>
          {timed && !follow && <button className="lyrics-follow" onClick={() => setFollow(true)}><ArrowDown size={13} />{pt ? 'Acompanhar letra' : 'Follow lyrics'}</button>}
        </div>
      </div>
    </dialog>
  </>;
}
