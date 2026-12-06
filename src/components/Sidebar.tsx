import type { Lang, LiveState, Profile } from '../types';
import { Brand } from './Icons';
import { Hint } from './ui/tooltip';
import Presence from './Presence';
import { safeUrl } from '../lib/urls';

export default function Sidebar({ profile, live, connected, lang, retryLyrics }: { profile: Profile; live: LiveState | null; connected: boolean | null; lang: Lang; retryLyrics: () => void }) {
  return <aside className="sidebar" aria-label={lang === 'pt' ? 'Perfil e atividade' : 'Profile and activity'}>
    <div className="identity">
      <img className="avatar" src={safeUrl(profile.avatarUrl, true) || '/media/avatar.jpg'} alt={`Avatar de ${profile.name}`} onError={event => { event.currentTarget.onerror = null; event.currentTarget.src = '/media/avatar.jpg'; }} />
      <h1 className="role">{lang === 'pt' ? 'Desenvolvedor Full Stack' : 'Full Stack Developer'}</h1>
      <div className="socials">
        {Object.entries(profile.links).filter(([, url]) => safeUrl(url, true)).map(([key, url]) => <Hint key={key} content={key === 'github' ? `GitHub / @${profile.github}` : key.charAt(0).toUpperCase() + key.slice(1)}>
          <a href={safeUrl(url, true)} target="_blank" rel="noreferrer" aria-label={key}><Brand name={key} size={29} /></a>
        </Hint>)}
      </div>
    </div>
    <Presence profile={profile} live={live} connected={connected} lang={lang} retryLyrics={retryLyrics} />
  </aside>;
}
