import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight, Star } from '@phosphor-icons/react';
import type { Lang, Profile, Repo } from '../types';
import type { Page } from '../lib/navigation';
import { safeUrl } from '../lib/urls';
import { repoLanguages } from '../lib/repos';
import { Brand } from './Icons';
import { MotionCard } from './MotionCard';
import { hasLanguageIcon, LanguageIcon } from './Stack';
import { Hint } from './ui/tooltip';
import './projects.css';

function Projects({ repos, profile, pt }: { repos: Repo[]; profile: Profile; pt: boolean }) {
  const [filter, setFilter] = useState('all');
  const [offset, setOffset] = useState(0);
  const projects = repos.map(repo => ({ repo, languages: repoLanguages(repo).filter(hasLanguageIcon) }));
  const languages = [...new Set(projects.flatMap(project => project.languages))];
  const selected = languages.includes(filter) ? filter : 'all';
  const filtered = selected === 'all' ? projects : projects.filter(project => project.languages.includes(selected));
  const [perPage, setPerPage] = useState(() => window.matchMedia('(max-width: 880px)').matches ? 2 : 4);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 880px)');
    const resize = () => { setPerPage(query.matches ? 2 : 4); setOffset(0); };
    query.addEventListener('change', resize);
    return () => query.removeEventListener('change', resize);
  }, []);
  const last = Math.max(0, Math.ceil(filtered.length / perPage) - 1);
  const current = Math.min(offset, last);
  const visible = filtered.slice(current * perPage, (current + 1) * perPage);
  function selectFilter(language: string) {
    setFilter(language);
    setOffset(0);
  }
  return <>
    <header className="page-heading compact-heading"><div><h2 id="page-title">{pt ? 'Projetos' : 'Projects'}<span>.</span></h2><p>{pt ? 'O que tenho construído.' : 'What I’ve been building.'}</p></div>{safeUrl(profile.links.github, true) && <a href={safeUrl(profile.links.github, true)} target="_blank" rel="noreferrer" aria-label="GitHub"><Brand name="github" size={20} /><ArrowUpRight size={15} /></a>}</header>
    <div className="projects-toolbar">
      <div className="project-filters" role="group" aria-label={pt ? 'Filtrar por linguagem' : 'Filter by language'}>
        <button type="button" aria-pressed={selected === 'all'} onClick={() => selectFilter('all')}>{pt ? 'Todos' : 'All'}</button>
        {languages.map(name => <Hint key={name} content={name}>
          <button type="button" aria-label={name} aria-pressed={selected === name} onClick={() => selectFilter(name)}><LanguageIcon name={name} /></button>
        </Hint>)}
      </div>
      <span className="project-total" role="status">{filtered.length} {pt ? 'projeto' : 'project'}{filtered.length === 1 ? '' : 's'}</span>
    </div>
    <div className="project-collection">{visible.map(({ repo, languages: names }) => <article className="repo project-card" key={repo.name}>
      <div className="repo-title"><a href={safeUrl(repo.url, true)} target="_blank" rel="noreferrer"><h3>{repo.name}</h3><ArrowUpRight size={16} /></a></div>
      <p className="repo-description">{repo.description || (pt ? 'Código e detalhes no GitHub.' : 'Code and details on GitHub.')}</p>
      <div className="repo-meta">
        {names.length > 0 && <ul className="repo-languages" aria-label={pt ? 'Linguagens do projeto' : 'Project languages'}>
          {names.map(name => <li key={name}><Hint content={name}>
            <span className="project-language" role="img" tabIndex={0} aria-label={name}><LanguageIcon name={name} /></span>
          </Hint></li>)}
        </ul>}
        <span className="repo-stars"><Star size={13} />{repo.stars}</span>
      </div>
    </article>)}</div>
    {!filtered.length && <div className="projects-empty"><p>{pt ? 'Nenhum repositório disponível por enquanto.' : 'No repositories available yet.'}</p><a href={safeUrl(profile.links.github, true)} target="_blank" rel="noreferrer">{pt ? 'Ver no GitHub' : 'View on GitHub'}<ArrowUpRight size={16} /></a></div>}
    {last > 0 && <nav className="project-pagination" aria-label={pt ? 'Páginas de projetos' : 'Project pages'}><button disabled={current === 0} aria-label={pt ? 'Projetos anteriores' : 'Previous projects'} onClick={() => setOffset(current - 1)}><ArrowLeft size={17} /></button><span>{current + 1} / {last + 1}</span><button disabled={current === last} aria-label={pt ? 'Próximos projetos' : 'Next projects'} onClick={() => setOffset(current + 1)}><ArrowRight size={17} /></button></nav>}
  </>;
}

const contactCopy: Record<string, { name: string; text: [string, string] }> = {
  discord: { name: 'Discord', text: ['Me chama por aqui', 'Say hello here'] },
  github: { name: 'GitHub', text: ['Projetos e contribuições', 'Projects and contributions'] },
  instagram: { name: 'Instagram', text: ['Além do código', 'Beyond the code'] },
  spotify: { name: 'Spotify', text: ['O que eu ouço', 'What I listen to'] },
};

function Contact({ profile, pt }: { profile: Profile; pt: boolean }) {
  const channels = [
    ...Object.entries(profile.links).map(([name, url]) => ({ name, url, title: contactCopy[name]?.name || name, text: contactCopy[name]?.text })),
    { name: 'server', url: profile.discordServer, title: pt ? 'Servidor Discord' : 'Discord server', text: ['Entre no servidor', 'Join the server'] },
  ].filter(channel => safeUrl(channel.url, true));
  const isDiscord = (name: string) => name === 'discord' || name === 'server';
  const columns = [
    channels.filter(channel => !isDiscord(channel.name)),
    channels.filter(channel => isDiscord(channel.name)),
  ].filter(column => column.length);
  return <>
    <header className="page-heading compact-heading"><div><h2 id="page-title">{pt ? 'Contato' : 'Contact'}<span>.</span></h2><p>{pt ? 'Tem uma ideia? Me chama.' : 'Have an idea? Say hello.'}</p></div></header>
    <div className="contact-links contact-collection">{columns.map(column =>
      <div className="contact-column" key={column[0].name}>{column.map(channel =>
        <MotionCard className={`contact-row${channel.name === 'server' ? ' contact-server' : ''}`} href={safeUrl(channel.url, true)} key={channel.name}>
          <span className="contact-channel-icon"><Brand name={channel.name === 'server' ? 'discord' : channel.name} size={27} /></span>
          <span className="contact-channel-copy"><strong>{channel.title}</strong><span>{channel.text?.[pt ? 0 : 1]}</span></span>
          <ArrowUpRight size={18} />
        </MotionCard>)}</div>)}</div>
  </>;
}

export default function PageContent({ page, lang, repos, profile }: { page: Exclude<Page, 'home'>; lang: Lang; repos: Repo[]; profile: Profile }) {
  const pt = lang === 'pt';
  const reduce = useReducedMotion();
  return <motion.section className={`page-content panel portfolio-page ${page}-page`} aria-labelledby="page-title" initial={reduce ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .2 }}>
    {page === 'projects' ? <Projects repos={repos} profile={profile} pt={pt} /> : page === 'contact' ? <Contact profile={profile} pt={pt} /> : <>
      <header className="page-heading"><h2 id="page-title">{page === 'media' ? (pt ? 'Mídia.' : 'Media.') : (pt ? 'Notas.' : 'Notes.')}</h2></header>
      <p>{page === 'media'
        ? (pt ? 'Nenhuma mídia publicada.' : 'No media published.')
        : (pt ? 'Ideias e notas de desenvolvimento.' : 'Ideas and development notes.')}</p>
    </>}
  </motion.section>;
}
