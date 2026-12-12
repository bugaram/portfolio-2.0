import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { IconArrowLeft as ArrowLeft, IconArrowRight as ArrowRight, IconArrowUpRight as ArrowUpRight, IconComet } from '@tabler/icons-react';
import type { Lang, Profile, Repo } from '../types';
import type { Page } from '../lib/navigation';
import { safeUrl } from '../lib/urls';
import { repoLanguages } from '../lib/repos';
import { Brand } from './Icons';
import { hasLanguageIcon, LanguageIcon } from './Stack';
import { Hint } from './ui/tooltip';
import './projects.css';

function projectPageSize() {
  const { innerHeight: h, innerWidth: w } = window;
  if (h < 570 || (w <= 660 && h < 800)) return 1;
  if (w <= 880 || h < 960) return 2;
  return h < 1100 ? 3 : 4;
}

function Projects({ repos, profile, pt }: { repos: Repo[]; profile: Profile; pt: boolean }) {
  const [filter, setFilter] = useState('all');
  const [offset, setOffset] = useState(0);
  const [expandableRepo, setExpandableRepo] = useState('');
  const indexRef = useRef<HTMLDivElement>(null);
  const projects = repos.map(repo => ({ repo, languages: repoLanguages(repo).filter(hasLanguageIcon) }));
  const languages = [...new Set(projects.flatMap(project => project.languages))];
  const selected = languages.includes(filter) ? filter : 'all';
  const filtered = selected === 'all' ? projects : projects.filter(project => project.languages.includes(selected));
  const [perPage, setPerPage] = useState(projectPageSize);
  useEffect(() => {
    const resize = () => setPerPage(projectPageSize());
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  const last = Math.max(0, Math.ceil(filtered.length / perPage) - 1);
  const current = Math.min(Math.floor(offset / perPage), last);
  const visible = filtered.slice(current * perPage, (current + 1) * perPage);
  const singleDescription = visible.length === 1 && visible[0].repo.description ? visible[0].repo.name : '';
  useLayoutEffect(() => {
    const index = indexRef.current;
    const stage = index?.closest('.frame-stage');
    const main = index?.closest('main');
    if (!stage || !main) return;
    const measure = () => {
      if (main.offsetHeight <= stage.clientHeight) return;
      if (perPage > 1) setPerPage(perPage - 1);
      else if (singleDescription) setExpandableRepo(singleDescription);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(main);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [current, perPage, selected, repos, pt, singleDescription]);
  function selectFilter(language: string) {
    setFilter(language);
    setOffset(0);
  }
  return <>
    <header className="folio-heading"><h1 id="page-title">{pt ? 'Projetos' : 'Projects'}<i>.</i></h1>{safeUrl(profile.links.github, true) && <a href={safeUrl(profile.links.github, true)} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={16} /></a>}</header>
    <div className="projects-toolbar">
      <div className="project-filters" role="group" aria-label={pt ? 'Filtrar por linguagem' : 'Filter by language'}>
        <button type="button" aria-pressed={selected === 'all'} onClick={() => selectFilter('all')}>{pt ? 'Todos' : 'All'}</button>
        {languages.map(name => <Hint key={name} content={name}>
          <button type="button" aria-label={name} aria-pressed={selected === name} onClick={() => selectFilter(name)}><LanguageIcon name={name} /></button>
        </Hint>)}
      </div>
      <span className="project-total" role="status">{filtered.length} {pt ? 'projeto' : 'project'}{filtered.length === 1 ? '' : 's'}</span>
    </div>
    <div className="folio-index" ref={indexRef}>{visible.map(({ repo, languages: names }, index) => <article className={`folio-entry${index === 0 ? ' folio-feature' : ''}`} key={repo.name}>
      <span className="folio-number">{String(current * perPage + index + 1).padStart(2, '0')}</span>
      <div className="folio-record">
        {index === 0 && <span className="folio-caption">{pt ? 'Em destaque' : 'In focus'}</span>}
        <h2><a href={safeUrl(repo.url, true)} target="_blank" rel="noreferrer">{repo.name}<ArrowUpRight size={20} /></a></h2>
        {repo.description && (expandableRepo === repo.name
          ? <details className="folio-description"><summary>{pt ? 'Descrição do projeto' : 'Project description'}</summary><p>{repo.description}</p></details>
          : <p>{repo.description}</p>)}
        <div className="folio-meta">
          {names.length > 0 && <span className="folio-languages">{names.map(name =>
            <span key={name} role="img" aria-label={name} title={name}><LanguageIcon name={name} /></span>
          )}</span>}
          <span className="folio-stars" role="img" aria-label={`${repo.stars} ${pt ? 'estrelas' : 'stars'}`}><IconComet aria-hidden="true" size={14} />{repo.stars}</span>
        </div>
      </div>
    </article>)}</div>
    {!filtered.length && <div className="projects-empty"><p>{pt ? 'Nenhum repositório disponível por enquanto.' : 'No repositories available yet.'}</p></div>}
    {last > 0 && <nav className="project-pagination" aria-label={pt ? 'Páginas de projetos' : 'Project pages'}><button disabled={current === 0} aria-label={pt ? 'Projetos anteriores' : 'Previous projects'} onClick={() => setOffset((current - 1) * perPage)}><ArrowLeft size={17} /></button><span aria-live="polite">{current + 1} / {last + 1}</span><button disabled={current === last} aria-label={pt ? 'Próximos projetos' : 'Next projects'} onClick={() => setOffset((current + 1) * perPage)}><ArrowRight size={17} /></button></nav>}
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
  const primary = channels.find(channel => channel.name === 'discord');
  const directory = channels.filter(channel => channel !== primary);
  return <>
    <header className="folio-heading"><h1 id="page-title">{pt ? 'Contato' : 'Contact'}<i>.</i></h1></header>
    {primary && <a className="directory-lead" href={safeUrl(primary.url, true)} target="_blank" rel="noreferrer">
      <span className="folio-caption"><Brand name="discord" size={19} /> Discord</span>
      <strong>{pt ? 'Iniciar conversa' : 'Start a conversation'} <ArrowUpRight size={32} /></strong>
    </a>}
    {directory.length > 0 && <section className="directory-list">
      <h2 className="folio-caption">{pt ? 'Diretório de canais' : 'Channel directory'}</h2>
      {directory.map(channel => <a className="directory-item" key={channel.name} href={safeUrl(channel.url, true)} target="_blank" rel="noreferrer">
        <Brand name={channel.name === 'server' ? 'discord' : channel.name} size={21} />
        <strong>{channel.title}</strong><span>{channel.text?.[pt ? 0 : 1]}</span><ArrowUpRight size={17} />
      </a>)}
    </section>}
    {!channels.length && <p>{pt ? 'Nenhum canal disponível por enquanto.' : 'No channels available yet.'}</p>}
  </>;
}

export default function PageContent({ page, lang, repos, profile }: { page: Exclude<Page, 'home' | 'discord'>; lang: Lang; repos: Repo[]; profile: Profile }) {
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
