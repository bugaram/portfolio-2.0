import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowsInSimple, ArrowsOutSimple, Check, Code, DotsThree, DownloadSimple, Eye, FileMd, FloppyDisk, UploadSimple, X } from '@phosphor-icons/react';
import type { FileId, Lang, Profile, Repo } from '../types';
import { documentKey, files, primaryFiles, storageRead } from '../lib/documents';
import { Hint } from './ui/tooltip';
import { MarkdownView } from './MarkdownView';

interface Document { source: string; saved: string; original: string }

export default function Editor({ fileId, setFileId, lang, repos, profile }: { fileId: FileId; setFileId: (id: FileId) => void; lang: Lang; repos: Repo[]; profile: Profile }) {
  const pt = lang === 'pt';
  const [documents, setDocuments] = useState<Record<string, Document>>({});
  const [mode, setMode] = useState<'preview' | 'source'>('preview');
  const [expanded, setExpanded] = useState(false);
  const [notice, setNotice] = useState('');
  const [failed, setFailed] = useState(false);
  const [cursor, setCursor] = useState({ line: 1, col: 1 });
  const input = useRef<HTMLInputElement>(null);
  const text = useRef<HTMLTextAreaElement>(null);
  const gutter = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const selectedTab = useRef<HTMLButtonElement>(null);
  const currentFile = files.find(file => file.id === fileId)!;
  const nested = !primaryFiles.some(file => file.id === fileId);
  const key = `${lang}.${fileId}`;
  const doc = documents[key];
  const dirty = !!doc && doc.source !== doc.saved;
  const isLocal = !!doc && doc.saved !== doc.original;

  useEffect(() => {
    if (documents[key]) return;
    const controller = new AbortController();
    setFailed(false);
    fetch(`/content/${lang}/${currentFile.name}`, { signal: controller.signal })
      .then(response => { if (!response.ok) throw new Error('Document unavailable'); return response.text(); })
      .then(original => {
        const saved = storageRead(documentKey(fileId, lang), original);
        if (!controller.signal.aborted) setDocuments(all => ({ ...all, [key]: { source: saved, saved, original } }));
      }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [key, fileId, lang, currentFile.name, documents]);

  useEffect(() => {
    setNotice(''); setCursor({ line: 1, col: 1 });
    if (preview.current) preview.current.scrollTop = 0;
    selectedTab.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    if (nested) document.getElementById('document-panel')?.focus({ preventScroll: true });
  }, [fileId, lang, nested]);

  useEffect(() => {
    if (!expanded) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setExpanded(false); };
    window.addEventListener('keydown', escape);
    return () => { document.body.style.overflow = before; window.removeEventListener('keydown', escape); };
  }, [expanded]);

  const save = useCallback(() => {
    if (!doc) return;
    try {
      localStorage.setItem(documentKey(fileId, lang), doc.source);
      setDocuments(all => ({ ...all, [key]: { ...doc, saved: doc.source } }));
      setNotice(pt ? 'Salvo neste navegador' : 'Saved in this browser');
    } catch { setNotice(pt ? 'Armazenamento indisponível. Baixe seu arquivo.' : 'Storage unavailable. Download your file.'); }
  }, [doc, fileId, lang, key, pt]);

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); save(); }
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [save]);

  function download() {
    if (!doc) return;
    const url = URL.createObjectURL(new Blob([doc.source], { type: 'text/markdown;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = currentFile.name; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function importFile(file?: File) {
    if (!file || !doc) return;
    if (!/\.(md|markdown|txt)$/i.test(file.name) || file.size > 2 * 1024 * 1024) { setNotice(pt ? 'Use um arquivo .md de até 2 MB.' : 'Use a .md file up to 2 MB.'); return; }
    const source = await file.text();
    setDocuments(all => ({ ...all, [key]: { ...doc, source } }));
    setMode('preview');
    setNotice(pt ? 'Importado. Salve para manter neste navegador.' : 'Imported. Save to keep in this browser.');
  }
  function restore() {
    if (!doc) return;
    try { localStorage.removeItem(documentKey(fileId, lang)); } catch { /* draft still resets in memory */ }
    setDocuments(all => ({ ...all, [key]: { ...doc, source: doc.original, saved: doc.original } }));
    setNotice(pt ? 'Versão original restaurada' : 'Original version restored');
  }
  const lineCount = doc?.source.split('\n').length ?? 0;
  return <section className={expanded ? 'editor editor-expanded' : 'editor'} aria-label={pt ? 'Arquivos do portfólio' : 'Portfolio files'}>
    <div className="editor-toolbar"><div className="editor-heading">{nested ? <Hint content={pt ? 'Voltar ao README' : 'Back to README'}><button className="icon-button document-back" aria-label={pt ? 'Voltar ao README' : 'Back to README'} onClick={() => setFileId('readme')}><ArrowLeft size={16} /></button></Hint> : <FileMd size={19} weight="duotone" />}<span id="document-heading">{nested ? currentFile.name : pt ? 'Documentos' : 'Documents'}</span>{dirty && <span className="tab-dot unsaved" />}</div>
      <div className="editor-actions">
        <div className="view-toggle" aria-label={pt ? 'Visualização do documento' : 'Document view'}><Hint content={pt ? 'Visualizar Markdown' : 'Preview Markdown'}><button aria-label={pt ? 'Visualizar Markdown' : 'Preview Markdown'} aria-pressed={mode === 'preview'} onClick={() => setMode('preview')}><Eye size={15} /><span>{pt ? 'Leitura' : 'Read'}</span></button></Hint><Hint content={pt ? 'Editar Markdown' : 'Edit Markdown'}><button aria-label={pt ? 'Editar Markdown' : 'Edit Markdown'} aria-pressed={mode === 'source'} onClick={() => setMode('source')}><Code size={15} /><span>{pt ? 'Código' : 'Source'}</span></button></Hint></div>
        <details className="file-menu" onClick={event => { if ((event.target as HTMLElement).closest('button')) event.currentTarget.open = false; }}>
          <summary aria-label={pt ? 'Ações do arquivo' : 'File actions'}><DotsThree size={20} /></summary>
          <div className="file-menu-items">
            <button onClick={() => input.current?.click()} disabled={!doc}><UploadSimple size={15} />{pt ? 'Importar Markdown' : 'Import Markdown'}</button>
            <button onClick={download} disabled={!doc} aria-label={pt ? 'Baixar Markdown' : 'Download Markdown'}><DownloadSimple size={15} />{pt ? 'Baixar Markdown' : 'Download Markdown'}<span>UTF-8</span></button>
            <button onClick={save} disabled={!doc} aria-label={pt ? 'Salvar no navegador' : 'Save in browser'}><FloppyDisk size={15} />{pt ? 'Salvar no navegador' : 'Save in browser'}<span>Ctrl S</span></button>
            <button onClick={() => setExpanded(!expanded)}>{expanded ? <ArrowsInSimple size={15} /> : <ArrowsOutSimple size={15} />}{pt ? (expanded ? 'Reduzir janela' : 'Expandir janela') : (expanded ? 'Restore window' : 'Expand window')}</button>
          </div>
        </details>
      </div>
    </div>
    <div className="file-tabs" role="tablist" aria-label={pt ? 'Documentos' : 'Documents'}>{primaryFiles.map((file, index) => <Hint key={file.id} content={`${file.name} · ${file.description[pt ? 0 : 1]}`} side="bottom"><button ref={file.id === fileId ? selectedTab : undefined} className={`file-tab ${file.id === fileId ? 'active' : ''}`} role="tab" id={`tab-${file.id}`} aria-label={file.name} aria-controls="document-panel" aria-selected={fileId === file.id} tabIndex={file.id === fileId || (nested && index === 0) ? 0 : -1} onKeyDown={event => { if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); const next = primaryFiles[(index + (event.key === 'ArrowRight' ? 1 : -1) + primaryFiles.length) % primaryFiles.length]; setFileId(next.id); requestAnimationFrame(() => document.getElementById(`tab-${next.id}`)?.focus()); } }} onClick={() => setFileId(file.id)}><span>{({ readme: pt ? 'Sobre' : 'About', projects: pt ? 'Projetos' : 'Projects', notes: pt ? 'Notas' : 'Notes', media: pt ? 'Mídia' : 'Media', links: pt ? 'Contato' : 'Contact' })[file.id]}</span></button></Hint>)}</div>
    <input ref={input} type="file" accept=".md,.markdown,.txt,text/markdown,text/plain" className="sr-only" aria-label={pt ? 'Importar arquivo Markdown' : 'Import Markdown file'} tabIndex={-1} onChange={event => { void importFile(event.target.files?.[0]); event.target.value = ''; }} />
    <div className="editor-body">
      <div id="document-panel" role="tabpanel" aria-labelledby={nested ? 'document-heading' : `tab-${fileId}`} tabIndex={-1} className="document-panel">
        {!doc ? <div className="document-loading">{failed ? (pt ? 'Não foi possível carregar este arquivo.' : 'Could not load this file.') : (pt ? 'Abrindo arquivo…' : 'Opening file…')}</div> : mode === 'preview' ? <div ref={preview} className="preview-scroll" key={key}><MarkdownView source={doc.source} lang={lang} fileId={fileId} openFile={setFileId} repos={repos} profile={profile} /></div> : <div className="source-editor"><div ref={gutter} className="source-gutter" aria-hidden="true">{Array.from({ length: lineCount }, (_, i) => <span key={i}>{i + 1}</span>)}</div><textarea ref={text} value={doc.source} className="source-textarea" aria-label={pt ? `Código de ${currentFile.name}` : `${currentFile.name} source`} spellCheck={false} wrap="off" onScroll={event => { if (gutter.current) gutter.current.scrollTop = event.currentTarget.scrollTop; }} onSelect={event => { const target = event.currentTarget; const before = target.value.slice(0, target.selectionStart); const lines = before.split('\n'); setCursor({ line: lines.length, col: lines[lines.length - 1].length + 1 }); }} onChange={event => { const source = event.target.value; setDocuments(all => ({ ...all, [key]: { ...doc, source } })); }} /></div>}
      </div>
    </div>
    {(notice || isLocal) && <div className="editor-notice" role="status"><Check size={12} /><span>{notice || (pt ? 'Você está vendo uma cópia local.' : 'You are viewing a local copy.')}</span>{isLocal && <button onClick={restore}>{pt ? 'restaurar original' : 'restore original'}</button>}{notice && <button className="icon-button" onClick={() => setNotice('')} aria-label={pt ? 'Fechar aviso' : 'Dismiss notice'}><X size={12} /></button>}</div>}
    {(mode === 'source' || dirty || isLocal) && <p className="local-edit-label">{pt ? 'Edições locais · não alteram o site' : 'Local edits · not saved to the site'}</p>}
    {mode === 'source' && <div className="editor-status"><span>{currentFile.name}</span><span><span className="line-count">Ln {cursor.line}, Col {cursor.col}</span><span>UTF-8</span></span></div>}
  </section>;
}
