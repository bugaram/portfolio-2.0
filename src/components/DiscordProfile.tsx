import { IconHeadphones as Headphones } from '@tabler/icons-react';
import type { Lang, LiveState, Profile } from '../types';
import { safeUrl } from '../lib/urls';
import Presence, { discordStatus } from './Presence';
import InlineLyrics from './InlineLyrics';
import { Brand } from './Icons';

interface Props {
  profile: Profile;
  live: LiveState | null;
  lang: Lang;
  connected: boolean | null;
  retryLyrics: () => void;
}

export default function DiscordProfile(props: Props) {
  const { profile, live, lang, connected } = props;
  const pt = lang === 'pt';
  const discord = connected ? live?.discord : undefined;
  const avatar = safeUrl(discord?.avatarUrl, true);
  const state = discord?.status;
  const status = discordStatus(state, connected, pt);
  const playing = connected && live?.nowPlaying?.isPlaying;
  const hasActivity = playing || discord?.activities.some(a => a.type !== 4 && a.name !== 'Spotify');
  const custom = discord?.activities.find(a => a.type === 4)?.state;
  return <section className="discord-view">
    <h1>Discord<span>.</span></h1>
    <div className="discord-pass">
      <div className="discord-cover" aria-hidden="true">{avatar && <img src={avatar} alt="" />}<Brand name="discord" size={30} /></div>
      <div className="discord-body">
        {avatar ? <img className="discord-face" src={avatar} alt="" /> : <span className="discord-face" aria-hidden="true"><Brand name="discord" size={30} /></span>}
        <div className="discord-id"><div><h2>{discord?.displayName || profile.name}</h2>{discord?.username && <small>@{discord.username}</small>}</div><span className="discord-status" data-state={state}><i />{status}</span></div>
        {custom && <p className="discord-custom">{custom}</p>}
        <section className="discord-activity">
          <h3>{pt ? 'Atividade agora' : 'Current activity'}</h3>
          {hasActivity ? <Presence {...props} /> : <p><Headphones size={20} />{!state || state === 'unavailable' ? status : pt ? 'Nenhum jogo ou música para mostrar agora.' : 'No game or music to show right now.'}</p>}
          {playing && !!live.lyrics?.lines.length && <InlineLyrics live={live} lang={lang} />}
        </section>
      </div>
    </div>
  </section>;
}
