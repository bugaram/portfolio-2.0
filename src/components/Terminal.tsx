import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { IconArrowUpRight as ArrowUpRight, IconTerminal2 as TerminalWindow, IconX as X } from '@tabler/icons-react';
import type { FileId, Lang, LiveState, Profile, Repo } from '../types';
import { files } from '../lib/documents';
import { runTerminalCommand, terminalCommands, terminalMark, type TerminalLine } from '../lib/terminal';

interface Entry { command: string; lines: TerminalLine[]; error?: boolean }
export default function Terminal({ active, lang, profile, repos, live, openFile, close }: { active: boolean; lang: Lang; profile: Profile; repos: Repo[]; live: LiveState | null; openFile: (id: FileId) => void; close: () => void }) {
  const pt = lang === 'pt';
  const [value, setValue] = useState('');
  const [entries, setEntries] = useState<Entry[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);
  const draft = useRef('');
  const input = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const requests = useRef(new Set<AbortController>());
  const [welcome, setWelcome] = useState(true);
  const [banner, setBanner] = useState(true);
  useEffect(() => () => { requests.current.forEach(controller => controller.abort()); }, []);
  useEffect(() => {
    const modal = dialog.current;
    if (!modal) return;
    if (!active) { modal.close(); return; }
    modal.showModal();
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (!matchMedia('(max-width: 600px)').matches) input.current?.focus({ preventScroll: true });
    else modal.focus({ preventScroll: true });
    return () => { document.body.style.overflow = before; if (modal.open) modal.close(); };
  }, [active]);
  useEffect(() => { if (active && scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight; }, [entries, active]);
  function clear() { setEntries([]); setWelcome(false); }
  async function run(command: string) {
    const trimmed = command.trim().slice(0, 300);
    if (!trimmed) return;
    const nextHistory = [...history, trimmed].slice(-80);
    setHistory(nextHistory); setHistoryIndex(null); setValue(''); draft.current = '';
    const result = runTerminalCommand(trimmed, { lang, profile, repos, live, history: nextHistory });
    if (result.action === 'clear') { clear(); return; }
    if (result.action === 'exit') { close(); return; }
    if (result.file) { openFile(result.file); return; }
    const entry: Entry = { command: trimmed, lines: result.lines };
    setEntries(all => [...all, entry].slice(-100));
    // cat reads only bundled Markdown files from a fixed manifest, never arbitrary paths.
    const document = /^\/?cat\s+(.+)$/i.exec(trimmed)?.[1];
    const file = files.find(item => item.name.toLowerCase() === document?.toLowerCase() || item.id === document?.toLowerCase());
    if (file) {
      const controller = new AbortController();
      requests.current.add(controller);
      try {
        const response = await fetch(`/content/${lang}/${file.name}`, { signal: controller.signal });
        if (!response.ok) throw new Error('Unavailable');
        const content = (await response.text()).slice(0, 24000);
        setEntries(all => all.map(item => item === entry ? { ...item, lines: [{ text: content }, { text: `${pt ? 'Ir para a página' : 'Go to page'} / ${file.description[pt ? 0 : 1]}`, file: file.id }] } : item));
      } catch {
        if (!controller.signal.aborted) setEntries(all => all.map(item => item === entry ? { ...item, error: true, lines: [{ text: pt ? 'Não foi possível ler o arquivo. Tente novamente.' : 'Could not read the file. Try again.' }] } : item));
      } finally { requests.current.delete(controller); }
    }
  }
  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'l') { event.preventDefault(); clear(); return; }
    if (event.key === 'Escape') { event.preventDefault(); close(); return; }
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      if (!history.length) return;
      if (historyIndex === null) draft.current = value;
      const next = event.key === 'ArrowUp' ? Math.max(0, (historyIndex ?? history.length) - 1) : Math.min(history.length, (historyIndex ?? history.length) + 1);
      setHistoryIndex(next === history.length ? null : next);
      setValue(next === history.length ? draft.current : history[next]);
    }
    if (event.key === 'Tab' && value.trim()) {
      event.preventDefault();
      const prefix = value.trimStart().replace(/^\//, '').toLowerCase();
      const choices = /^(cat|open)\s/.test(prefix) ? files.map(file => `${prefix.split(' ')[0]} ${file.name}`) : terminalCommands;
      const matches = choices.filter(command => command.toLowerCase().startsWith(prefix));
      if (matches.length === 1) setValue(matches[0] + (matches[0].includes(' ') ? '' : ' '));
      else if (matches.length) setEntries(all => [...all, { command: value, lines: [{ text: matches.join('  ') }] }].slice(-100));
    }
  }
  return <dialog ref={dialog} className="terminal-modal" aria-label="Terminal" tabIndex={-1} onCancel={event => { event.preventDefault(); close(); }} onKeyDown={event => {
    if (event.key !== 'Tab' || event.defaultPrevented) return;
    const controls = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), [tabindex="0"]')].filter(node => node.getClientRects().length);
    const first = controls[0], last = controls[controls.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === event.currentTarget)) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && (document.activeElement === last || document.activeElement === event.currentTarget)) { event.preventDefault(); first?.focus(); }
  }} onClick={event => {
    if (event.target !== event.currentTarget) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) close();
  }}><section className="terminal-panel" aria-label={pt ? 'Sessão do terminal' : 'Terminal session'}>
    <header className="terminal-header"><span><TerminalWindow size={17} />ygor@portfolio: ~</span><div><span className="terminal-count">{history.length} cmd</span><button onClick={clear}>{pt ? 'Limpar' : 'Clear'}</button><button className="icon-button" onClick={close} aria-label={pt ? 'Fechar terminal' : 'Close terminal'}><X size={18} /></button></div></header>
    <div ref={scroll} className="terminal-scroll" tabIndex={0} aria-label={pt ? 'Saída do terminal' : 'Terminal output'}>
      {/* The signature banner survives `clear`; only the hint block and log are cleared. */}
      <div className="terminal-banner">{banner
        ? <img src="/media/console-signature.png" alt="" onError={() => setBanner(false)} />
        : <pre aria-label="Ygor">{terminalMark}</pre>}</div>
      {welcome && <div className="terminal-welcome"><p>{pt ? 'Ygor / Full Stack. Código, música e algumas ideias.' : 'Ygor / Full Stack. Code, music, and a few ideas.'}</p><p className="terminal-muted">{pt ? 'Digite help para explorar. Tab completa os comandos.' : 'Type help to explore. Tab completes commands.'}</p><div className="terminal-suggestions">{['help', 'projects', 'stack', 'cat README.md'].map(command => <button key={command} onClick={() => { void run(command); input.current?.focus({ preventScroll: true }); }}>{command}<ArrowUpRight size={11} /></button>)}</div></div>}
      <div role="log" aria-live="polite" aria-relevant="additions text" className="terminal-log">{entries.map((entry, index) => <div className={`terminal-entry${entry.error ? ' terminal-error' : ''}`} key={index}><div className="terminal-command"><span>ygor</span><span>~ $</span><span>{entry.command}</span></div>{entry.lines.map((line, i) => <div key={i} className="terminal-line">{line.file ? <button onClick={() => openFile(line.file!)}>{line.text}<ArrowUpRight size={12} /></button> : line.href ? <a href={line.href} target="_blank" rel="noreferrer">{line.text}<ArrowUpRight size={12} /></a> : <span>{line.text}</span>}</div>)}</div>)}</div>
    </div>
    <form className="terminal-form" onSubmit={event => { event.preventDefault(); void run(value); }}><label htmlFor="terminal-input"><span>ygor</span> ~ $</label><input id="terminal-input" ref={input} value={value} maxLength={300} autoComplete="off" autoCapitalize="off" spellCheck={false} aria-label={pt ? 'Comando do terminal' : 'Terminal command'} placeholder={pt ? 'Digite help…' : 'Type help…'} onChange={event => { setValue(event.target.value); setHistoryIndex(null); }} onKeyDown={keyDown} /><button type="submit" aria-label={pt ? 'Executar comando' : 'Run command'}>↵</button></form>
    <footer className="terminal-footer"><span>↑↓ {pt ? 'histórico' : 'history'}</span><span>Tab {pt ? 'completar' : 'complete'}</span><span>Ctrl L {pt ? 'limpar' : 'clear'}</span><span>Esc {pt ? 'sair' : 'close'}</span></footer>
  </section></dialog>;
}
