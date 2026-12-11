import { DISCORD_USER_ID, LANYARD_WS_URL } from "../config.mjs";
import { invalidateCache } from "../lib/cache.mjs";

export const PRESENCE_TTL_MS = 60000;
let socket = null;
let presence = null;
let frameAt = 0;
let attempt = 1000;
let reconnect;
let heartbeat;
let started = false;

function resetPresence() {
  presence = null;
  frameAt = 0;
  clearInterval(heartbeat);
  invalidateCache("discord");
  invalidateCache("state");
}

function schedule() {
  if (!started) return;
  reconnect = setTimeout(launch, attempt);
  attempt = Math.min(attempt * 2, 30000);
}

function launch() {
  let link;
  try {
    link = new WebSocket(LANYARD_WS_URL);
  } catch {
    schedule();
    return;
  }
  socket = link;
  link.onmessage = event => {
    if (socket !== link) return;
    let frame;
    try {
      frame = JSON.parse(event.data);
    } catch {
      return;
    }
    if (frame?.op === 1) {
      const interval = frame.d?.heartbeat_interval;
      if (!Number.isSafeInteger(interval) || interval <= 0) return link.close();
      link.send(JSON.stringify({ op: 2, d: { subscribe_to_id: DISCORD_USER_ID } }));
      clearInterval(heartbeat);
      heartbeat = setInterval(() => {
        if (link.readyState === 1) link.send(JSON.stringify({ op: 3 }));
      }, interval);
      return;
    }
    if (frame?.op !== 0 || !["INIT_STATE", "PRESENCE_UPDATE"].includes(frame.t)) return;
    attempt = 1000;
    presence = frame.d?.discord_user?.id === DISCORD_USER_ID && frame.d.discord_status ? frame.d : null;
    frameAt = Date.now();
    invalidateCache("discord");
    invalidateCache("state");
  };
  link.onclose = () => {
    if (socket !== link) return;
    socket = null;
    resetPresence();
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
  const link = socket;
  socket = null;
  resetPresence();
  link?.close();
}

export function presenceSnapshot() {
  return socket?.readyState === 1 && Date.now() - frameAt < PRESENCE_TTL_MS ? presence : null;
}

export function lanyardStatus() {
  return { subscribed: started, connected: socket?.readyState === 1, lastFrame: frameAt || null };
}
