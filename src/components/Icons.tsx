import { siDiscord, siGithub, siInstagram, siSpotify, siYoutube, type SimpleIcon } from 'simple-icons';

const brands: Record<string, SimpleIcon> = { github: siGithub, discord: siDiscord, spotify: siSpotify, instagram: siInstagram, youtube: siYoutube };
export function Brand({ name, size = 19 }: { name: string; size?: number }) {
  const icon = brands[name];
  return icon ? <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={icon.path} /></svg> : null;
}
