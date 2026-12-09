export type Lang = 'pt' | 'en';
export type FileId = 'readme' | 'projects' | 'notes' | 'media' | 'links';
export interface Profile {
  name: string;
  github: string;
  avatarUrl: string;
  links: { github: string; discord: string; spotify: string; instagram: string };
  discordServer: string;
  configured: { github: boolean; discord: boolean; spotify: boolean };
}
export interface Track {
  track: string; artist: string; album: string; artUrl: string | null;
  progressMs: number; durationMs: number; isPlaying: boolean; source: string; url: string | null; trackId?: string | null;
}
interface DiscordActivity {
  type: number; name: string; details: string | null; state: string | null;
  imageUrl: string | null; smallImageUrl: string | null; smallText: string | null;
  timestamps: { start: number | null; end: number | null };
  buttons: string[]; buttonUrls: (string | null)[];
}
export interface LiveState {
  nowPlaying: Track | null;
  generatedAt: string;
  discord: { status: string; displayName: string | null; username: string | null; avatarUrl: string | null; link: string; activities: DiscordActivity[] };
  lyrics?: { synced: boolean; provider: string | null; lines: { time: number | null; text: string }[] } | null;
  lyricsLoading?: boolean;
  lyricsError?: boolean;
}
export interface Repo { name: string; description: string; url: string; language: string | null; stars: number; languages?: Record<string, number> }
