import { GITHUB_USER } from '../config.mjs';
import { fetchText } from '../lib/upstream.mjs';

function attributes(tag) {
  return Object.fromEntries(Array.from(tag.matchAll(/\s+([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g), match => [
    match[1].toLowerCase(), match[2] ?? match[3],
  ]));
}

function invalid() {
  throw new Error('Invalid contribution calendar');
}

export function parseContributions(html) {
  const counts = new Map();
  for (const [, tag, text] of html.matchAll(/<tool-tip\b([^>]*)>([\s\S]*?)<\/tool-tip>/gi)) {
    const count = /^\s*(No|\d+(?:,\d{3})*)\s+contributions?\s+on\b/i.exec(text);
    if (count) counts.set(attributes(tag).for, /^no$/i.test(count[1]) ? 0 : Number(count[1].replaceAll(',', '')));
  }
  const days = [];
  for (const [tag] of html.matchAll(/<td\b[^>]*\bdata-date\s*=[^>]*>/gi)) {
    const { 'data-date': date, 'data-level': intensity, id } = attributes(tag);
    const count = counts.get(id);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^[0-4]$/.test(intensity) || !Number.isSafeInteger(count)) invalid();
    days.push({ date, count, level: Number(intensity) });
  }
  days.sort((a, b) => a.date.localeCompare(b.date));
  if (days.length < 365 || days.length > 372) invalid();
  let previous;
  let total = 0;
  for (const day of days) {
    const time = Date.parse(day.date);
    if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== day.date || (previous !== undefined && time - previous !== 86400000)) invalid();
    previous = time;
    total += day.count;
  }
  return { days, total };
}

export async function getGithubContributions() {
  if (!GITHUB_USER) throw new Error('GitHub account not configured');
  const html = await fetchText(`https://github.com/users/${encodeURIComponent(GITHUB_USER)}/contributions`, {
    headers: { Accept: 'text/html', 'Accept-Language': 'en-US' },
  }, 8000);
  return { user: GITHUB_USER, ...parseContributions(html) };
}
