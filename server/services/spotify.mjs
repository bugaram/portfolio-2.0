import { SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN } from "../config.mjs";
import { fetchJson } from "../lib/upstream.mjs";

let spotifyToken = null;

async function spotifyAccessToken() {
  if (!SPOTIFY_CLIENT_ID || !SPOTIFY_CLIENT_SECRET || !SPOTIFY_REFRESH_TOKEN) return null;
  if (spotifyToken && spotifyToken.expiresAt > Date.now() + 5000) return spotifyToken.token;
  const body = new URLSearchParams({ grant_type: "refresh_token", refresh_token: SPOTIFY_REFRESH_TOKEN });
  const basic = Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString("base64");
  const json = await fetchJson("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!json?.access_token) return null;
  spotifyToken = { token: json.access_token, expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000 };
  return spotifyToken.token;
}

export async function getSpotifyNowPlaying() {
  const token = await spotifyAccessToken();
  if (!token) return null;
  const res = await fetch("https://api.spotify.com/v1/me/player/currently-playing", {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(10000),
  });
  if (res.status === 204 || !res.ok) return null;
  const json = await res.json();
  if (!json?.item) return null;
  const it = json.item;
  return {
    track: it.name ?? "",
    artist: (it.artists ?? []).map((a) => a.name).join(", "),
    album: it.album?.name ?? "",
    artUrl: it.album?.images?.[0]?.url ?? null,
    progressMs: json.progress_ms ?? 0,
    durationMs: it.duration_ms ?? 0,
    isPlaying: Boolean(json.is_playing),
    source: "Spotify",
    trackId: it.id ?? null,
    url: it.external_urls?.spotify ?? null,
  };
}
