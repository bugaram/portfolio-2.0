import {
  NAME, GITHUB_USER, DISCORD_USER_ID, DISCORD_LINK, INSTAGRAM_LINK, SPOTIFY_PROFILE_URL,
  SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN,
} from '../config.mjs';
import { json } from '../lib/http.mjs';
import { getGithubProfile } from '../services/github.mjs';

export async function profile(req, res) {
  const gh = await getGithubProfile().catch(() => null);
  return json(req, res, 200, {
    name: NAME, github: GITHUB_USER,
    discordServer: 'https://discord.gg/eWmTdV94Dp',
    avatarUrl: gh?.avatarUrl || '/media/avatar.jpg',
    links: {
      github: gh?.htmlUrl || (GITHUB_USER ? `https://github.com/${GITHUB_USER}` : ''),
      discord: DISCORD_LINK, spotify: SPOTIFY_PROFILE_URL, instagram: INSTAGRAM_LINK,
    },
    configured: {
      github: Boolean(GITHUB_USER), discord: Boolean(DISCORD_USER_ID),
      spotify: Boolean(SPOTIFY_CLIENT_ID && SPOTIFY_CLIENT_SECRET && SPOTIFY_REFRESH_TOKEN),
    },
  }, 60, 120);
}
