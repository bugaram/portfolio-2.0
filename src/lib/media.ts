export type MediaKind = 'image' | 'audio' | 'video';

export function mediaKind(src: string, title?: string | null): MediaKind | null {
  // A Markdown title can identify signed/extensionless file URLs without a CORS lookup.
  let url: URL;
  try { url = new URL(src, 'https://portfolio.invalid'); } catch { return null; }
  if (!['http:', 'https:'].includes(url.protocol)) return null;
  if (title === 'audio' || title === 'video' || title === 'image') return title;
  if (/\.(mp4|webm|mov|m4v|ogv)$/i.test(url.pathname)) return 'video';
  if (/\.(mp3|wav|ogg|m4a|flac|aac|opus)$/i.test(url.pathname)) return 'audio';
  if (/\.(png|jpe?g|gif|webp|avif|svg)$/i.test(url.pathname)) return 'image';
  return null;
}
