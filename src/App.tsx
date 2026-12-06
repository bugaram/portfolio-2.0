import { useCallback, useEffect, useState } from 'react';
import Editor from './components/Editor';
import Sidebar from './components/Sidebar';
import { Hint, TooltipProvider } from './components/ui/tooltip';
import { usePortfolio } from './hooks/usePortfolio';
import { files, storageRead } from './lib/documents';
import type { FileId, Lang } from './types';

function initialFile(): FileId {
  const hash = window.location.hash.slice(1);
  return files.find(file => file.id === hash)?.id ?? 'readme';
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() => storageRead('directory.language', 'pt') === 'en' ? 'en' : 'pt');
  const [fileId, setFile] = useState<FileId>(initialFile);
  const { profile, live, repos, connected, retryLyrics } = usePortfolio();
  const pt = lang === 'pt';
  const setFileId = useCallback((id: FileId) => { if (id === fileId) return; setFile(id); history.pushState(null, '', `#${id}`); }, [fileId]);
  useEffect(() => {
    const change = () => setFile(initialFile());
    window.addEventListener('hashchange', change);
    window.addEventListener('popstate', change);
    return () => { window.removeEventListener('hashchange', change); window.removeEventListener('popstate', change); };
  }, []);
  useEffect(() => { document.documentElement.lang = pt ? 'pt-BR' : 'en'; try { localStorage.setItem('directory.language', lang); } catch { /* optional preference */ } }, [lang, pt]);
  return <TooltipProvider delayDuration={180} skipDelayDuration={100}>
    <div className="site">
      <a className="skip-link" href="#document-panel">{pt ? 'Pular para o conteúdo' : 'Skip to content'}</a>
      <div className="site-wrap">
        <header className="site-header">
          <div className="language-switch" aria-label={pt ? 'Idioma' : 'Language'}>{(['pt', 'en'] as const).map(value => <Hint key={value} content={value === 'pt' ? 'Português' : 'English'}><button onClick={() => setLang(value)} aria-label={value === 'pt' ? 'Português' : 'English'} aria-pressed={lang === value}>{value.toUpperCase()}</button></Hint>)}</div>
        </header>
        <main className="main-layout" data-enter>
          <Sidebar profile={profile} live={live} connected={connected} lang={lang} retryLyrics={retryLyrics} />
          <Editor fileId={fileId} setFileId={setFileId} lang={lang} repos={repos} profile={profile} />
        </main>
      </div>
    </div>
  </TooltipProvider>;
}
