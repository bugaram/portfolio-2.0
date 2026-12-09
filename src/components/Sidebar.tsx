import { ArrowUpRight, Code, GameController, Headphones } from '@phosphor-icons/react';
import type { FileId, Lang, LiveState, Profile } from '../types';
import { Brand } from './Icons';
import { Hint } from './ui/tooltip';
import Presence from './Presence';
import InlineLyrics from './InlineLyrics';
import { safeUrl } from '../lib/urls';

export default function Sidebar({ profile, live, connected, lang, retryLyrics, openFile }: { profile: Profile; live: LiveState | null; connected: boolean | null; lang: Lang; retryLyrics: () => void; openFile: (id: FileId) => void }) {
  const pt = lang === 'pt';
  return <aside className="sidebar" aria-label={lang === 'pt' ? 'Perfil e atividade' : 'Profile and activity'}>
    <section className="identity panel">
      <div className="profile-top"><img className="avatar" src={safeUrl(profile.avatarUrl, true) || '/media/avatar.jpg'} alt={`Avatar de ${profile.name}`} onError={event => { event.currentTarget.onerror = null; event.currentTarget.src = '/media/avatar.jpg'; }} /><div><strong>Ygor</strong><span>@{profile.github}</span></div><Code size={24} /></div>
      <div className="profile-intro"><span className="profile-eyebrow">{pt ? 'Desenvolvedor' : 'Developer'}</span><h1 className="role">Full Stack<span>.</span></h1><p>{pt ? 'Tenho 17 anos e sou desenvolvedor Full Stack.' : 'I am 17 and a Full Stack developer.'}</p><p className="profile-detail">{pt ? 'Entre uma ideia e outra, transformo código em coisas que funcionam.' : 'Between one idea and the next, I turn code into things that work.'}</p></div>
      <button className="profile-readme" onClick={() => openFile('projects')}>{pt ? 'Conheça meus projetos' : 'Explore my projects'}<ArrowUpRight size={16} /></button>
      <div className="socials compact-socials">
        {Object.entries(profile.links).filter(([, url]) => safeUrl(url, true)).map(([key, url]) => <Hint key={key} content={key === 'github' ? `GitHub / @${profile.github}` : key.charAt(0).toUpperCase() + key.slice(1)}>
          <a href={safeUrl(url, true)} target="_blank" rel="noreferrer" aria-label={key}><Brand name={key} size={29} /></a>
        </Hint>)}
      </div>
    </section>
    <section className="activity-panel panel" aria-label={pt ? 'Atividade agora' : 'Activity now'}><Presence profile={profile} live={live} connected={connected} lang={lang} retryLyrics={retryLyrics} /></section>
    {live?.nowPlaying?.isPlaying ? <InlineLyrics live={live} lang={lang} /> : <div className="interests-panel panel"><span><Code size={17} />{pt ? 'Código' : 'Code'}</span><span><Headphones size={17} />{pt ? 'Música' : 'Music'}</span><span><GameController size={17} />{pt ? 'Jogos & anime' : 'Games & anime'}</span></div>}
  </aside>;
}
