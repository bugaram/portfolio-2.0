// Normalização da presença do Lanyard: mesma forma para frames do WebSocket e para a resposta REST.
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

export function normalizePresence(p) {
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