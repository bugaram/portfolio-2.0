import { MUSIXMATCH_API_KEY, MUSIXMATCH_BASE } from "../config.mjs";
import { cached, invalidateCache } from "../lib/cache.mjs";
import { fetchJson } from "../lib/upstream.mjs";

function parseLrc(lrc) {
  const out = [];
  const re = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
  for (const raw of String(lrc).split("\n")) {
    re.lastIndex = 0;
    const stamps = [];
    let m;
    let lastIndex = 0;
    while ((m = re.exec(raw)) !== null) {
      const frac = m[3] ? Number(`0.${m[3]}`) : 0;
      stamps.push(Number(m[1]) * 60 + Number(m[2]) + frac);
      lastIndex = re.lastIndex;
    }
    if (!stamps.length) continue;
    const text = raw.slice(lastIndex).trim();
    if (!text) continue;
    for (const t of stamps) out.push({ time: t * 1000, text });
  }
  return out.sort((a, b) => a.time - b.time);
}

export async function getLyrics(artist, track, album, durationSec, trackId) {
  if (!artist?.trim() || !track?.trim()) return null;
  const key = `${artist}|${track}|${album ?? ""}|${trackId ?? ""}`.toLowerCase();
  const cacheKey = `lyrics:${key}`;
  const result = await cached(cacheKey, 86400000, () => fetchLyrics(artist, track, album, durationSec, trackId)).catch(() => null);
  if (!result?.lines?.length) invalidateCache(cacheKey);
  return result;
}

async function fetchLyrics(artist, track, album, durationSec, trackId) {
  let result = null;
  if (MUSIXMATCH_API_KEY && trackId) {
    try {
      const sp = new URLSearchParams({ format: "json", apikey: MUSIXMATCH_API_KEY, track_spotify_id: trackId, subtitle_format: "lrc" });
      const json = await fetchJson(`${MUSIXMATCH_BASE}/ws/1.1/track.subtitle.get?${sp}`).catch(() => null);
      const subtitle = json?.message?.body?.subtitle;
      const body = subtitle?.subtitle_body ?? "";
      const lines = body ? parseLrc(body) : [];
      if (lines.length) result = { synced: true, provider: "Musixmatch", lines };
    } catch { /* fall through */ }
  }
  if (!result) {
    try {
      const sp = new URLSearchParams({ artist_name: artist, track_name: track });
      if (album) sp.set("album_name", album);
      if (durationSec) sp.set("duration", String(Math.round(durationSec)));
      const hit = await fetchJson(`https://lrclib.net/api/get?${sp}`).catch(() => null);
      let synced = hit?.syncedLyrics;
      let plain = hit?.plainLyrics;
      if (!synced) {
        const results = await fetchJson(`https://lrclib.net/api/search?${new URLSearchParams({ track_name: track, artist_name: artist })}`).catch(() => []);
        const normalize = text => String(text ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
        const candidates = (Array.isArray(results) ? results : []).filter(r =>
          normalize(r.trackName) === normalize(track) && normalize(r.artistName) === normalize(artist)
          && (!durationSec || !r.duration || Math.abs(r.duration - durationSec) < 15));
        const best = candidates.find(r => r.syncedLyrics) ?? candidates.find(r => r.plainLyrics);
        if (best) { synced = best.syncedLyrics; plain = best.plainLyrics; }
      }
      const lines = synced ? parseLrc(synced) : (plain ? String(plain).split(/\r?\n/).filter((x) => x.trim()).map((text) => ({ time: null, text: text.trim() })) : []);
      result = { synced: Boolean(synced) && lines.some((l) => l.time !== null), provider: "LRCLib", lines };
    } catch { result = null; }
  }
  return result;
}
