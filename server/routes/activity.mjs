import { cached } from '../lib/cache.mjs';
import { json } from '../lib/http.mjs';
import { getDiscord } from '../services/discord.mjs';
import { getState } from '../services/state.mjs';
import { getLyrics } from '../services/lyrics.mjs';

export async function state(req, res) {
  return json(req, res, 200, await cached('state', 3000, getState));
}

export async function nowPlaying(req, res) {
  const { nowPlaying } = await getState();
  return json(req, res, 200, { nowPlaying });
}

export async function discord(req, res) {
  return json(req, res, 200, await getDiscord(), 5, 15);
}

export async function lyrics(req, res, { searchParams: params }) {
  const data = await getLyrics(
    params.get('artist') ?? '', params.get('track') ?? '', params.get('album') ?? undefined,
    Number(params.get('duration')) || undefined, params.get('trackId') ?? undefined,
  );
  return json(req, res, 200, data ?? { synced: false, provider: null, lines: [] }, data?.lines?.length ? 86400 : 0);
}
