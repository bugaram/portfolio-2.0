import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ArrowsOutSimple, MusicNotes, Pause, Play, SpeakerHigh, SpeakerSlash, X } from '@phosphor-icons/react';
import { mediaKind } from '../lib/media';
import { safeUrl } from '../lib/urls';

function format(seconds: number) {
  if (!Number.isFinite(seconds)) return '0:00';
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
}

export function AudioPlayer({ src, title }: { src: string; title: string }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState(false);
  const progress = duration ? position / duration : 0;
  useEffect(() => {
    const audio = ref.current;
    return () => { audio?.pause(); };
  }, [src]);
  async function toggle() {
    const audio = ref.current;
    if (!audio) return;
    if (audio.paused) { try { await audio.play(); } catch { setError(true); } }
    else audio.pause();
  }
  return <span className="audio-player media-embed">
    <audio ref={ref} src={src} preload="metadata" muted={muted}
      onLoadedMetadata={e => setDuration(e.currentTarget.duration)} onTimeUpdate={e => setPosition(e.currentTarget.currentTime)}
      onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} onError={() => setError(true)} />
    <span className="audio-art"><MusicNotes size={24} weight="light" /></span>
    <span className="audio-content">
      <span className="audio-top"><strong>{title}</strong></span>
      <span className="waveform" aria-hidden="true">{Array.from({ length: 58 }, (_, i) => <i key={i} style={{ height: `${14 + Math.abs(Math.sin(i * 2.7) * Math.cos(i * .39)) * 86}%`, opacity: i / 58 <= progress ? 1 : .25 }} />)}</span>
      <input className="audio-seek" aria-label={`Posição de ${title}`} type="range" min="0" max={duration || 1} step="0.01" value={position} disabled={!duration} onChange={e => { if (ref.current) ref.current.currentTime = Number(e.target.value); setPosition(Number(e.target.value)); }} />
      <span className="audio-bottom"><span>{error ? 'Não foi possível carregar o áudio.' : `${format(position)} / ${format(duration)}`}</span></span>
    </span>
    <span className="audio-controls"><button className="play-button" onClick={toggle} aria-label={playing ? `Pausar ${title}` : `Reproduzir ${title}`} disabled={error}>{playing ? <Pause size={15} weight="fill" /> : <Play size={15} weight="fill" />}</button><button className="icon-button" onClick={() => setMuted(!muted)} aria-label={muted ? 'Ativar som' : 'Silenciar'}>{muted ? <SpeakerSlash size={16} /> : <SpeakerHigh size={16} />}</button></span>
  </span>;
}

export function MediaImage({ src, alt }: { src: string; alt: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [failed, setFailed] = useState(false);
  if (failed) return <span className="media-error">Imagem indisponível: {alt}</span>;
  return <span className="image-embed media-embed">
    <button className="image-open" onClick={() => dialog.current?.showModal()} aria-label={`Ampliar ${alt}`}>
      <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} />
      <span className="image-expand"><ArrowsOutSimple size={16} /></span>
    </button>
    <dialog ref={dialog} className="image-dialog" aria-label={alt} onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <button className="dialog-close icon-button" aria-label="Fechar imagem" onClick={() => dialog.current?.close()} autoFocus><X size={22} /></button>
      <img src={src} alt={alt} />
      <a href={src} target="_blank" rel="noreferrer">Abrir original <ArrowUpRight size={14} /></a>
    </dialog>
  </span>;
}

function VideoPlayer({ src, title }: { src: string; title: string }) {
  const [failed, setFailed] = useState(false);
  return <span className="video-embed media-embed">{failed ? <a className="media-error" href={src} target="_blank" rel="noreferrer">Não foi possível reproduzir {title || 'o vídeo'}. Abrir original <ArrowUpRight size={14} /></a> : <video src={src} controls playsInline preload="metadata" aria-label={title || 'Vídeo'} onError={() => setFailed(true)} />}</span>;
}

export function MarkdownMedia({ src = '', alt = '', title }: { src?: string; alt?: string; title?: string | null }) {
  if (!safeUrl(src, true)) return <span className="unavailable-link">{alt || 'URL de mídia inválida'}</span>;
  let pathname = '';
  try { pathname = new URL(src, window.location.origin).pathname; } catch { return <span>URL de mídia inválida</span>; }
  const kind = mediaKind(src, title);
  if (kind === 'video') return <VideoPlayer key={src} src={src} title={alt} />;
  if (kind === 'audio') return <AudioPlayer key={src} src={src} title={alt || pathname.split('/').pop() || 'Áudio'} />;
  return <MediaImage key={src} src={src} alt={alt} />;
}
