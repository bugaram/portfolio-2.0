async function request(url, options, timeoutMs, format) {
  const response = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(timeoutMs),
    headers: { 'User-Agent': 'portfolio/1.0 (+https://localhost)', ...options.headers },
  });
  if (!response.ok) {
    const error = new Error(`HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return format === 'json' ? response.json() : response.text();
}

export const fetchJson = (url, options = {}, timeoutMs = 10000) => request(url, options, timeoutMs, 'json');
export const fetchText = (url, options = {}, timeoutMs = 10000) => request(url, options, timeoutMs, 'text');
