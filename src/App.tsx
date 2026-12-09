import { useCallback, useEffect, useRef, useState } from 'react';
import { Code, FolderSimple, House, TerminalWindow, EnvelopeSimple } from '@phosphor-icons/react';
import Sidebar from './components/Sidebar';
import Terminal from './components/Terminal';
import PageContent from './components/PageContent';
import { HomeLinks, HomeStack } from './components/Home';
import { Hint, TooltipProvider } from './components/ui/tooltip';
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
  const [dockHidden, setDockHidden] = useState(false);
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
    // Retired bookmarks return to the profile on the home page.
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
    const label = page === 'projects' ? (pt ? 'Projetos' : 'Projects') : page === 'contact' ? (pt ? 'Contato' : 'Contact') : page === 'media' ? (pt ? 'Mídia' : 'Media') : page === 'notes' ? (pt ? 'Notas' : 'Notes') : 'Full Stack';
    document.title = `${label} — Ygor`;
  }, [page, pt]);
  useEffect(() => {
    // The dock tucks away when it would sit on top of a link or button.
    const nav = document.querySelector('.dock');
    if (!nav) return;
    let frame = 0;
    let timer = 0;
    const overlaps = () => {
      const dock = nav.getBoundingClientRect();
      if (!dock.width || !dock.height) return false;
      for (const el of document.querySelectorAll('a,button,input,select,textarea,[role="button"],[role="link"]')) {
        if (nav.contains(el) || el.closest('dialog') || el.closest('[aria-hidden="true"]')) continue;
        const rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) continue;
        if (rect.bottom > dock.top && rect.top < dock.bottom && rect.right > dock.left && rect.left < dock.right) return true;
      }
      return false;
    };
    const update = () => setDockHidden(overlaps());
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        clearTimeout(timer);
        timer = window.setTimeout(update, 120);
      });
    };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    document.addEventListener('portfolio:navigate', schedule);
    const poll = window.setInterval(update, 600);
    schedule();
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      document.removeEventListener('portfolio:navigate', schedule);
      clearInterval(poll);
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, []);
  const navigation = [
    { id: 'home', label: pt ? 'Início' : 'Home', icon: House, active: home },
    { id: 'projects', label: pt ? 'Projetos' : 'Projects', icon: FolderSimple, active: page === 'projects' },
    { id: 'contact', label: pt ? 'Contato' : 'Contact', icon: EnvelopeSimple, active: page === 'contact' },
  ] as const;
  return <TooltipProvider delayDuration={180} skipDelayDuration={100}>
    <div className="site">
      <a className="skip-link" href="#portfolio-content">{pt ? 'Pular para o conteúdo' : 'Skip to content'}</a>
      <div className="site-wrap">
        <header className="site-header">
          <a className="site-brand" href="/" onClick={event => { if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return; event.preventDefault(); navigate('home'); }} aria-label={pt ? 'Ygor — início' : 'Ygor — home'}><Code size={20} /><strong>ygor<span>.</span></strong></a>
          <div className="language-switch" aria-label={pt ? 'Idioma' : 'Language'}>{(['pt', 'en'] as const).map(value => <button key={value} onClick={() => setLang(value)} aria-label={value === 'pt' ? 'Português' : 'English'} aria-pressed={lang === value}>{value.toUpperCase()}</button>)}</div>
        </header>
        <main id="portfolio-content" tabIndex={-1} className={`main-layout ${home ? 'view-home' : 'view-content'}${page === 'projects' || page === 'contact' ? ' view-portfolio' : ''}`} data-enter>
          <div className="home-stack" hidden={!home}><HomeStack lang={lang} /></div>
          <Sidebar profile={profile} live={live} connected={connected} lang={lang} retryLyrics={retryLyrics} openFile={openFile} />
          <div className="home-links" hidden={!home}>{home && <HomeLinks profile={profile} repos={repos} lang={lang} openFile={openFile} />}</div>
          {!home && <PageContent key={page} page={page} lang={lang} repos={repos} profile={profile} />}
        </main>
        <footer className="site-footer">© {new Date().getFullYear()} Ygor</footer>
      </div>
      <nav className="dock" data-hidden={dockHidden} aria-label={pt ? 'Navegação principal' : 'Main navigation'}>{navigation.map(item => <Hint key={item.id} content={item.label}><a id={`dock-${item.id}`} href={pagePaths[item.id]} onClick={event => { if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return; event.preventDefault(); navigate(item.id); }} aria-label={item.label} aria-current={item.active ? 'page' : undefined}><item.icon size={18} weight={item.active ? 'fill' : 'regular'} /><span>{item.label}</span></a></Hint>)}<Hint content="Terminal"><button id="dock-terminal" onClick={event => openTerminal(event.currentTarget)} aria-label="Terminal" aria-haspopup="dialog" aria-expanded={terminalOpen}><TerminalWindow size={18} /></button></Hint></nav>
      <Terminal active={terminalOpen} lang={lang} profile={profile} repos={repos} live={live} openFile={openFile} close={closeTerminal} />
    </div>
  </TooltipProvider>;
}
