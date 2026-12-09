const cache = new Map();
const limit = 500;

export function invalidateCache(key) {
  cache.delete(key);
}

function store(key, entry) {
  cache.set(key, entry);
  if (cache.size <= limit) return;
  const now = Date.now();
  for (const [id, item] of cache) {
    if (!item.promise && now - item.at >= item.ttl) cache.delete(id);
    if (cache.size <= limit / 2) break;
  }
  while (cache.size > limit) cache.delete(cache.keys().next().value);
}

// Concurrent readers share a request; a failed refresh can reuse the last good value.
export async function cached(key, ttl, load) {
  const now = Date.now();
  const hit = cache.get(key);
  if (hit && !hit.promise && now - hit.at < hit.ttl) {
    if (hit.error) throw hit.error;
    return hit.value;
  }
  if (hit?.promise && now - hit.at < ttl) return hit.promise;

  const stale = hit && 'value' in hit ? hit.value : undefined;
  const promise = Promise.resolve().then(load).then(value => {
    store(key, { at: Date.now(), ttl, value });
    return value;
  }, error => {
    if (stale !== undefined) {
      store(key, { at: Date.now(), ttl: Math.min(ttl, 60000), value: stale });
      return stale;
    }
    store(key, { at: Date.now(), ttl: Math.min(ttl, 10000), error });
    throw error;
  });
  store(key, { at: now, ttl, promise });
  return promise;
}
