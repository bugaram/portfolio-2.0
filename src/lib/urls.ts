// Validate the URL the browser will interpret, including links supplied by APIs.
export function safeUrl(value: string | null | undefined, resource = false): string | undefined {
  if (!value) return undefined;
  const candidate = value.trim();
  if (!candidate || /[\u0000-\u0020\u007f\\]/.test(candidate) || candidate.startsWith('//')) return undefined;
  try {
    const url = new URL(candidate, 'https://portfolio.invalid/');
    const protocols = resource ? ['http:', 'https:'] : ['http:', 'https:', 'mailto:'];
    if (!protocols.includes(url.protocol) || url.username || url.password) return undefined;
    return candidate;
  } catch { return undefined; }
}
