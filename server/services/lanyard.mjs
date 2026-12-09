// Uma única conexão Lanyard por processo: todos os visitantes leem a mesma presença, e o servidor
// só abre socket quando DISCORD_USER_ID está configurado.
import { DISCORD_USER_ID, LANYARD_WS_URL } from "../config.mjs";
import { invalidateCache } from "../lib/cache.mjs";
import { normalizePresence } from "../lib/presence.mjs";

// O Lanyard manda heartbeat a cada ~30s; sem frame novo nesse tempo a presença deixa de servir.
export const PRESENCE_TTL_MS = 60000;
const RECONNECT_MIN_MS = 1000;
const RECONNECT_MAX_MS = 30000;

let socket = null;
let presence = null;
let frameAt = 0;
let attempt = RECONNECT_MIN_MS;
let reconnect = 0;
let started = false;

function schedule() {
  if (!started || reconnect) return;
  reconnect = setTimeout(() => {
    reconnect = 0;
    launch();
  }, attempt);
  attempt = Math.min(attempt * 2, RECONNECT_MAX_MS);
}

function launch() {
  if (!started || !DISCORD_USER_ID || socket) return;
  let link;
  try {
    link = new WebSocket(LANYARD_WS_URL);
  } catch {
    schedule();
    return;
  }
  socket = link;
  link.onopen = () => {
    attempt = RECONNECT_MIN_MS;
    const send = payload => { try { link.send(JSON.stringify(payload)); } catch { /* socket fechando */ } };
    send({ op: 2, d: { subscribe_to_id: DISCORD_USER_ID } });
    send({ op: 1 }); // o handshake do Lanyard espera o primeiro heartbeat
  };
  link.onmessage = event => {
    let frame;
    try {
      frame = JSON.parse(event.data);
    } catch {
      return;
    }
    if (frame?.op === 1) {
      // Heartbeat: rebate para manter a sessão viva e marcar a conexão como saudável.
      try { link.send(JSON.stringify({ op: 1 })); } catch { /* socket fechando */ }
      frameAt = Date.now();
      return;
    }
    if (frame?.op !== 0) return;
    if (frame.t !== "INIT_STATE" && frame.t !== "PRESENCE_UPDATE") return;
    presence = normalizePresence(frame.d ?? {});
    frameAt = Date.now();
    // Quem tem presença em cache pode servir o valor novo já na próxima requisição.
    invalidateCache("discord-presence");
    invalidateCache("state");
  };
  link.onerror = () => { /* o close chega em seguida e trata a reconexão */ };
  link.onclose = () => {
    if (socket === link) socket = null;
    schedule();
  };
}

export function ensureLanyard() {
  if (started || !DISCORD_USER_ID) return;
  started = true;
  launch();
}

export function stopLanyard() {
  started = false;
  clearTimeout(reconnect);
  reconnect = 0;
  const link = socket;
  socket = null;
  presence = null;
  try { link?.close(); } catch { /* já fechado */ }
}

// Presença só serve com conexão viva; fora isso o chamador cai para a normalização via REST.
export function presenceSnapshot() {
  if (!presence || Date.now() - frameAt > PRESENCE_TTL_MS) return null;
  return presence;
}

export function lanyardStatus() {
  return { subscribed: started, connected: Boolean(socket && socket.readyState === 1), lastFrame: frameAt || null };
}