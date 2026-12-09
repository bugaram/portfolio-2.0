import { DISCORD_LINK, DISCORD_USER_ID, LANYARD_BASE, LANYARD_WS_URL } from "../config.mjs";
import { cached } from "../lib/cache.mjs";
import { fetchJson } from "../lib/upstream.mjs";

function normalizeStatus(v) {
  const s = typeof v === "string" ? v.toLowerCase() : "";
  return s === "online" || s === "idle" || s === "dnd" ? s : "offline";
}

function normalizeActivity(a) {
  if (!a || typeof a !== "object") return null;
  const type = Number(a.type ?? 0);
  const name = typeof a.name === "string" ? a.name : "";
  const details = typeof a.details === "string" ? a.details : null;
  const state = typeof a.state === "string" ? a.state : null;
  const app = typeof a.application_id === "string" || typeof a.applicationId === "string" ? (a.application_id ?? a.applicationId) : null;
  const image = value => {
    if (typeof value !== "string") return null;
    if (/^https?:\/\//.test(value)) return value;
    if (value.startsWith("mp:")) return `https://media.discordapp.net/${value.slice(3)}`;
    if (app && /^[a-zA-Z0-9_-]+$/.test(value)) return `https://cdn.discordapp.com/app-assets/${app}/${value}.png`;
    return null;
  };
  const timestamp = value => typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;
  const rawButtons = Array.isArray(a.buttons) ? a.buttons : [];
  const rawUrls = a.button_urls ?? a.metadata?.button_urls;
  const urls = Array.isArray(rawUrls) ? rawUrls : [];
  const buttons = rawButtons.map((button, index) => ({
    label: typeof button === "string" ? button : typeof button?.label === "string" ? button.label : "",
    url: typeof button?.url === "string" ? button.url : typeof urls[index] === "string" ? urls[index] : null,
  })).filter(button => button.label);
  return {
    type, name, details, state, app,
    imageUrl: image(a.assets?.large_image ?? a.assets?.largeImage ?? a.assets?.largeImageUrl),
    smallImageUrl: image(a.assets?.small_image ?? a.assets?.smallImage ?? a.assets?.smallImageUrl),
    smallText: typeof a.assets?.small_text === "string" ? a.assets.small_text : null,
    timestamps: { start: timestamp(a.timestamps?.start), end: timestamp(a.timestamps?.end) },
    buttons: buttons.map(button => button.label), buttonUrls: buttons.map(button => button.url),
  };
}

function normalizeSpotify(sp) {
  if (!sp || typeof sp !== "object") return null;
  const trackId = sp.track_id ?? sp.trackId ?? sp.sync_id ?? null;
  return {
    trackId: trackId ? String(trackId) : null,
    song: sp.song ?? sp.track ?? sp.name ?? "",
    artist: Array.isArray(sp.artist) ? sp.artist.join(", ") : (sp.artist ?? ""),
    album: sp.album ?? "",
    artUrl: sp.album_art_url ?? sp.albumArtUrl ?? null,
    start: sp.timestamps?.start ?? null,
    end: sp.timestamps?.end ?? null,
  };
}

function normalizePresence(p) {
  const raw = Array.isArray(p?.activities) ? p.activities : [];
  const activities = raw.map(normalizeActivity).filter((a) => a && a.type !== 4 && a.name);
  const spotify = normalizeSpotify(p?.spotify);
  const listeningRaw = raw.find((x) => x?.type === 2 || x?.name === "Spotify");
  const listening = spotify?.song ?? (listeningRaw ? (listeningRaw.details ?? listeningRaw.name ?? null) : null);
  return {
    status: normalizeStatus(p?.discord_status ?? p?.status),
    activities, spotify, listening,
    listening_to_spotify: Boolean(p?.listening_to_spotify ?? p?.listeningToSpotify ?? spotify),
  };
}

function fetchDiscordPresence() {
  return new Promise((resolve) => {
    let done = false;
    let timer;
    let ws;
    const finish = (v) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try { ws?.close(); } catch { /* noop */ }
      resolve(v);
    };
    if (!DISCORD_USER_ID) { finish(null); return; }
    try { ws = new WebSocket(LANYARD_WS_URL); } catch { finish(null); return; }
    timer = setTimeout(() => finish(null), 5000);
    const subscribe = () => {
      try { ws.send(JSON.stringify({ op: 2, d: { subscribe_to_id: DISCORD_USER_ID } })); } catch { finish(null); }
    };
    ws.addEventListener("open", subscribe);
    ws.addEventListener("message", (ev) => {
      try {
        const data = JSON.parse(ev.data);
        if (data.op === 1) { subscribe(); return; }
        if (data.op !== 0) return;
        if (data.t !== "INIT_STATE" && data.t !== "PRESENCE_UPDATE") return;
        finish(normalizePresence(data.d ?? {}));
      } catch { /* ignore frame */ }
    });
    ws.addEventListener("error", () => finish(null));
    ws.addEventListener("close", () => finish(null));
  });
}

export async function getDiscord() {
  const [profile, presence] = await Promise.all([
    cached("discord", 30000, () => DISCORD_USER_ID ? fetchJson(`${LANYARD_BASE}/v1/users/${DISCORD_USER_ID}`) : Promise.resolve(null)).catch(() => null),
    cached("discord-presence", 3000, fetchDiscordPresence).catch(() => null),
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
