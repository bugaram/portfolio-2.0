import { ArrowUpRight, BracketsCurly, EnvelopeSimple, FolderSimple } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import type { FileId, Lang, Profile, Repo } from '../types';
import { Stack } from './Stack';
import { Brand } from './Icons';
import { Hint } from './ui/tooltip';
import { safeUrl } from '../lib/urls';
import { pagePaths } from '../lib/navigation';

const stackGroups = [
  { title: ['Linguagens', 'Languages'], names: ['Dart', 'TypeScript', 'JavaScript', 'C++', 'Kotlin', 'Go', 'Lua', 'Python', 'Rust'] },
  { title: ['Interfaces', 'Interfaces'], names: ['Flutter', 'Next.js', 'React', 'Svelte', 'Angular'] },
  { title: ['Backend & ferramentas', 'Backend & tools'], names: ['Node.js', 'MongoDB', 'Postgres', 'Docker', 'Linux', 'Git', 'GitHub Actions'] },
];

export function HomeStack({ lang }: { lang: Lang }) {
  return <section className="stack-panel panel" aria-labelledby="stack-heading"><div className="stack-panel-title"><h2 id="stack-heading"><span>TECH</span><span>STACK.</span></h2><BracketsCurly size={25} /></div><div className="stack-groups">{stackGroups.map(group => <div className="stack-group" key={group.title[0]}><h3>{group.title[lang === 'pt' ? 0 : 1]}</h3><Stack names={group.names} /></div>)}</div><span className="stack-caption">21 {lang === 'pt' ? 'tecnologias, muitas possibilidades.' : 'technologies, many possibilities.'}</span></section>;
}

export function HomeLinks({ profile, repos, lang, openFile }: { profile: Profile; repos: Repo[]; lang: Lang; openFile: (id: FileId) => void }) {
  const pt = lang === 'pt';
  const [index, setIndex] = useState(0);
  const [focused, setFocused] = useState(false);
  const reduceMotion = useReducedMotion();
  const count = repos.length;
  const name = repos[index % (count || 1)]?.name ?? (pt ? 'Ver projetos' : 'View projects');
  useEffect(() => {
    if (count < 2 || focused || reduceMotion) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setIndex(i => (i + 1) % count);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [count, focused, reduceMotion]);
  const socialLinks = Object.entries(profile.links).filter(([key, url]) => safeUrl(url, true) && key !== 'spotify').slice(0, 3);
  const social = (key: string, url: string) => <Hint key={key} content={key === 'github' ? 'GitHub' : key.charAt(0).toUpperCase() + key.slice(1)}><a href={safeUrl(url, true)} target="_blank" rel="noreferrer" aria-label={key}><Brand name={key} size={25} /></a></Hint>;
  return <>
    <section className="links-panel" aria-labelledby="links-heading"><h2 id="links-heading">LINKS<span>.</span></h2><div className="home-socials">{socialLinks.slice(0, 1).map(([key, url]) => social(key, url))}<Hint content={pt ? 'Contato' : 'Contact'}><button onClick={() => openFile('links')} aria-label={pt ? 'Contato' : 'Contact'}><EnvelopeSimple size={25} /></button></Hint>{socialLinks.slice(1).map(([key, url]) => social(key, url))}</div></section>
    <a className="projects-launch" href={pagePaths.projects} onClick={event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openFile('projects');
    }} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      aria-label={pt ? 'Explorar projetos' : 'Explore projects'} aria-describedby="home-project-index">
      <span className="tile-eyebrow"><FolderSimple size={18} />{pt ? 'Em código' : 'In code'}<ArrowUpRight size={20} /></span>
      <h2>{pt ? <>PROJE<br />TOS.</> : <>PROJ<br />ECTS.</>}</h2>
      <span className="home-project-index" id="home-project-index">
        <span className="home-project-name" key={name}>{name}</span>
      </span>
    </a>
    <section className="archive-panel panel"><h2>{pt ? 'TEM UMA IDEIA?' : 'HAVE AN IDEA?'}</h2><button onClick={() => openFile('links')}>{pt ? 'Vamos conversar' : 'Let’s talk'}<ArrowUpRight size={17} /></button></section>
  </>;
}
