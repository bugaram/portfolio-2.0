import { fileURLToPath } from 'node:url';

const env = process.env;

export const DIST = fileURLToPath(new URL('../dist', import.meta.url));
export const PORT = Number(env.PORT ?? 8787);
export const NAME = env.nome ?? env.NAME ?? 'ygor';
export const GITHUB_USER = env.GITHUB_USER ?? '';
export const GITHUB_TOKEN = env.GITHUB_TOKEN ?? '';
export const DISCORD_USER_ID = env.DISCORD_USER_ID ?? '';
export const DISCORD_LINK = DISCORD_USER_ID ? `https://discord.com/users/${DISCORD_USER_ID}` : '';
export const INSTAGRAM_LINK = env.INSTAGRAM_USER ? `https://www.instagram.com/${env.INSTAGRAM_USER}/` : '';
export const SPOTIFY_PROFILE_URL = env.SPOTIFY_PROFILE_URL || '';
export const LANYARD_BASE = env.LANYARD_BASE ?? 'https://api.lanyard.rest';
export const LANYARD_WS_URL = env.LANYARD_WS_URL ?? 'wss://api.lanyard.rest/socket';
export const SPOTIFY_CLIENT_ID = env.SPOTIFY_CLIENT_ID ?? '';
export const SPOTIFY_CLIENT_SECRET = env.SPOTIFY_CLIENT_SECRET ?? '';
export const SPOTIFY_REFRESH_TOKEN = env.SPOTIFY_REFRESH_TOKEN ?? '';
export const MUSIXMATCH_BASE = env.MUSIXMATCH_BASE ?? 'https://api.musixmatch.com';
export const MUSIXMATCH_API_KEY = env.MUSIXMATCH_API_KEY ?? '';
