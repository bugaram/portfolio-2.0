import { NAME } from "../config.mjs";
import { getDiscord } from "./discord.mjs";
import { getSpotifyNowPlaying } from "./spotify.mjs";

export async function getState() {
  const [spotify, discord] = await Promise.all([getSpotifyNowPlaying().catch(() => null), getDiscord()]);
  const ds = discord?.spotify;
  const discordSpotify = ds && discord?.listening_to_spotify ? {
    track: ds.song ?? "",
    artist: ds.artist ?? "",
    album: ds.album ?? "",
    artUrl: ds.artUrl ?? null,
    progressMs: ds.start ? Math.max(0, Date.now() - ds.start) : 0,
    durationMs: ds.start && ds.end ? Math.max(0, ds.end - ds.start) : 0,
    isPlaying: true,
    source: "Discord Spotify",
    trackId: ds.trackId ?? null,
    url: ds.trackId ? `https://open.spotify.com/track/${ds.trackId}` : null,
  } : null;
  const nowPlaying = (spotify?.isPlaying ? spotify : null) ?? discordSpotify ?? null;
  return { generatedAt: new Date().toISOString(), nowPlaying, discord, spotifyLink: nowPlaying?.url ?? null, name: NAME };
}
