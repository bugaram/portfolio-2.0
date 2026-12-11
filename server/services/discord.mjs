import { resolve4 } from "node:dns";
import { get } from "node:https";
import { DISCORD_LINK, DISCORD_USER_ID, LANYARD_BASE } from "../config.mjs";
import { cached } from "../lib/cache.mjs";
import { fetchJson } from "../lib/upstream.mjs";
import { normalizePresence } from "../lib/presence.mjs";
import { ensureLanyard, presenceSnapshot } from "./lanyard.mjs";

async function readLanyard() {
  const url = new URL(`/v1/users/${DISCORD_USER_ID}`, LANYARD_BASE);
  try {
    return await fetchJson(url);
  } catch (error) {
    if (error.cause?.code !== "ENOTFOUND" || url.origin !== "https://api.lanyard.rest") return null;
  }
  return new Promise(resolve => {
    const request = get(url, {
      signal: AbortSignal.timeout(5000),
      lookup(host, options, callback) {
        resolve4(host, (error, addresses) => {
          if (error) return callback(error);
          if (options.all) return callback(null, addresses.map(address => ({ address, family: 4 })));
          callback(null, addresses[0], 4);
        });
      },
    }, async response => {
      try {
        if (response.statusCode !== 200) {
          response.resume();
          return resolve(null);
        }
        response.setEncoding("utf8");
        let body = "";
        for await (const chunk of response) body += chunk;
        resolve(JSON.parse(body));
      } catch {
        resolve(null);
      }
    });
    request.on("error", () => resolve(null));
  });
}

export async function getDiscord() {
  ensureLanyard();
  let data = presenceSnapshot();
  if (!data && DISCORD_USER_ID) {
    const rest = await cached("discord", 10000, readLanyard);
    data = presenceSnapshot() ?? (rest?.success && rest.data?.discord_user?.id === DISCORD_USER_ID ? rest.data : null);
  }
  const user = data?.discord_user;
  let avatarUrl = null;
  if (user?.avatar) {
    const format = user.avatar.startsWith("a_") ? "gif" : "png";
    avatarUrl = `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${format}`;
  } else if (user && /^\d+$/.test(user.id)) {
    const index = Number(user.discriminator) ? Number(user.discriminator) % 5 : Number((BigInt(user.id) >> 22n) % 6n);
    avatarUrl = `https://cdn.discordapp.com/embed/avatars/${index}.png`;
  }
  return {
    ...normalizePresence(data),
    link: DISCORD_LINK,
    username: user?.username ?? null,
    displayName: user?.global_name ?? user?.username ?? null,
    avatarUrl,
    id: DISCORD_USER_ID,
  };
}
