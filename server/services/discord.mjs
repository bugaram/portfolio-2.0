import { DISCORD_LINK, DISCORD_USER_ID, LANYARD_BASE } from "../config.mjs";
import { cached } from "../lib/cache.mjs";
import { fetchJson } from "../lib/upstream.mjs";
import { normalizePresence } from "../lib/presence.mjs";
import { ensureLanyard, presenceSnapshot } from "./lanyard.mjs";

export async function getDiscord() {
  ensureLanyard();
  const [profile, presence] = await Promise.all([
    cached("discord", 30000, () => DISCORD_USER_ID ? fetchJson(`${LANYARD_BASE}/v1/users/${DISCORD_USER_ID}`) : Promise.resolve(null)).catch(() => null),
    Promise.resolve(presenceSnapshot()),
  ]);
  const d = profile?.data ?? {};
  const u = d.discord_user ?? d.user ?? {};
  const id = u.id ?? d.id ?? DISCORD_USER_ID;
  const avatarHash = u.avatar ?? d.avatar ?? null;
  const avatarUrl = d.avatar_url ?? u.avatar_url ?? (avatarHash ? `https://cdn.discordapp.com/avatars/${id}/${avatarHash}.png` : null);
  const rest = normalizePresence(d);
  const p = presence ?? rest;
  return {
    status: p.status ?? rest.status ?? "offline",
    listening: p.listening ?? rest.listening ?? null,
    link: DISCORD_LINK,
    username: u.username ?? d.username ?? null,
    displayName: u.global_name ?? u.display_name ?? u.username ?? d.global_name ?? d.username ?? null,
    avatarUrl,
    id,
    activities: p.activities ?? rest.activities ?? [],
    spotify: p.spotify ?? rest.spotify ?? null,
    listening_to_spotify: Boolean(p.listening_to_spotify ?? rest.listening_to_spotify),
  };
}
