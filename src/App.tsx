import { useCallback, useEffect, useRef, useState } from 'react';
import { IconFolder as FolderSimple, IconHome as House, IconTerminal2 as TerminalWindow, IconMail as EnvelopeSimple, IconBrandDiscord as DiscordLogo } from '@tabler/icons-react';
import DiscordProfile from './components/DiscordProfile';
import Terminal from './components/Terminal';
import PageContent from './components/PageContent';
import Home from './components/Home';
import ThemeSwitch from './components/ThemeSwitch';
import { TooltipProvider } from './components/ui/tooltip';
import { usePortfolio } from './hooks/usePortfolio';
import { storageRead } from './lib/documents';
import { currentPage, filePages, pagePaths, type Page } from './lib/navigation';
import type { FileId, Lang } from './types';

export default function App() {
  const [lang, setLang] = useState<Lang>(() => storageRead('directory.language', 'pt') === 'en' ? 'en' : 'pt');
  const [page, setPage] = useState<Page>(currentPage);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const { profile, live, repos, connected, retryLyrics } = usePortfolio();
  const terminalOpener = useRef<HTMLElement | null>(null);
  const pt = lang === 'pt';
  const home = page === 'home';
  const navigate = useCallback((next: Page) => {
    document.dispatchEvent(new Event('portfolio:navigate'));
    setTerminalOpen(false);
    if (window.location.pathname !== pagePaths[next] || window.location.hash) history.pushState(null, '', pagePaths[next]);
    setPage(next);
  }, []);
  const openFile = useCallback((id: FileId) => navigate(filePages[id]), [navigate]);
  const openTerminal = useCallback((trigger: HTMLElement) => {
    document.dispatchEvent(new Event('portfolio:navigate'));
    terminalOpener.current = trigger;
    setTerminalOpen(true);
  }, []);
  const closeTerminal = useCallback(() => {
    setTerminalOpen(false);
    requestAnimationFrame(() => terminalOpener.current?.focus({ preventScroll: true }));
  }, []);
  useEffect(() => {
    const change = () => {
      document.dispatchEvent(new Event('portfolio:navigate'));
      const legacy = window.location.hash.slice(1);
      if (Object.hasOwn(filePages, legacy)) history.replaceState(null, '', pagePaths[filePages[legacy as FileId]]);
      else if (legacy === 'home') history.replaceState(null, '', '/');
      else if (legacy === 'terminal') history.replaceState(null, '', pagePaths[currentPage()]);
      else if (window.location.pathname.replace(/\/$/, '') === '/sobre') history.replaceState(null, '', '/');
      setPage(currentPage());
      setTerminalOpen(legacy === 'terminal');
    };
    const hashChange = () => { if (window.location.hash) change(); };
    if (window.location.hash || window.location.pathname.replace(/\/$/, '') === '/sobre') change();
    window.addEventListener('popstate', change);
    window.addEventListener('hashchange', hashChange);
    return () => { window.removeEventListener('popstate', change); window.removeEventListener('hashchange', hashChange); };
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (!home) document.getElementById('portfolio-content')?.focus({ preventScroll: true });
  }, [page, home]);
  useEffect(() => { document.documentElement.lang = pt ? 'pt-BR' : 'en'; try { localStorage.setItem('directory.language', lang); } catch { /* optional preference */ } }, [lang, pt]);
  useEffect(() => {
    const label = page === 'discord' ? 'Discord' : page === 'projects' ? (pt ? 'Projetos' : 'Projects') : page === 'contact' ? (pt ? 'Contato' : 'Contact') : page === 'media' ? (pt ? 'Mídia' : 'Media') : page === 'notes' ? (pt ? 'Notas' : 'Notes') : 'GitHub';
    document.title = `${label} — Ygor`;
  }, [page, pt]);
  const navigation = [
    { id: 'home', label: pt ? 'Início' : 'Home', icon: House, active: home },
    { id: 'discord', label: 'Discord', icon: DiscordLogo, active: page === 'discord' },
    { id: 'projects', label: pt ? 'Projetos' : 'Projects', icon: FolderSimple, active: page === 'projects' },
    { id: 'contact', label: pt ? 'Contato' : 'Contact', icon: EnvelopeSimple, active: page === 'contact' },
  ] as const;
  return <TooltipProvider delayDuration={180} skipDelayDuration={100}>
    <div className="site">
      <a className="skip-link" href="#portfolio-content">{pt ? 'Pular para o conteúdo' : 'Skip to content'}</a>
      <div className="site-wrap">
        <header className="site-header">
          <nav className="frame-nav" aria-label={pt ? 'Navegação principal' : 'Main navigation'}>
            {navigation.map(item => <a key={item.id} id={`dock-${item.id}`} href={pagePaths[item.id]} onClick={event => { if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return; event.preventDefault(); navigate(item.id); }} aria-current={item.active ? 'page' : undefined}><item.icon size={16} /><span>{item.label}</span></a>)}
          </nav>
          <div className="frame-tools"><ThemeSwitch lang={lang} /><button className="frame-terminal" id="dock-terminal" aria-label="Terminal" title="Terminal" onClick={event => openTerminal(event.currentTarget)} aria-haspopup="dialog" aria-expanded={terminalOpen}><TerminalWindow size={18} /></button><div className="language-switch" aria-label={pt ? 'Idioma' : 'Language'}>{(['pt', 'en'] as const).map(value => <button key={value} onClick={() => setLang(value)} aria-label={value === 'pt' ? 'Português' : 'English'} aria-pressed={lang === value}>{value.toUpperCase()}</button>)}</div></div>
        </header>
        <div key={page} className="frame-stage"><main id="portfolio-content" tabIndex={-1} className={`main-layout ${home ? 'view-home' : 'view-content'}${page === 'projects' || page === 'contact' ? ' view-portfolio' : ''}`} data-enter>
          {page === 'home' ? <Home profile={profile} lang={lang} /> : page === 'discord' ? <DiscordProfile profile={profile} live={live} connected={connected} lang={lang} retryLyrics={retryLyrics} /> : <PageContent key={page} page={page} lang={lang} repos={repos} profile={profile} />}
        </main></div>
        <footer className="site-footer">© {new Date().getFullYear()} Ygor</footer>
      </div>
      <Terminal active={terminalOpen} lang={lang} profile={profile} repos={repos} live={live} openFile={openFile} close={closeTerminal} />
    </div>
  </TooltipProvider>;
}
