import type { FileId, Lang, LiveState, Profile, Repo } from '../types';
import { files } from './documents';
import { stackNames } from '../components/Stack';
import { repoLanguages } from './repos';
import { safeUrl } from './urls';

export const terminalCommands = ['help', 'whoami', 'about', 'projects', 'stack', 'contact', 'now', 'ls', 'cat', 'open', 'pwd', 'date', 'echo', 'history', 'clear', 'exit'];
export const terminalMark = [
  '██╗   ██╗ ██████╗  ██████╗ ██████╗ ',
  '╚██╗ ██╔╝██╔════╝ ██╔═══██╗██╔══██╗',
  ' ╚████╔╝ ██║  ███╗██║   ██║██████╔╝',
  '  ╚██╔╝  ██║   ██║██║   ██║██╔══██╗',
  '   ██║   ╚██████╔╝╚██████╔╝██║  ██║',
  '   ╚═╝    ╚═════╝  ╚═════╝ ╚═╝  ╚═╝',
].join('\n');

export interface TerminalLine { text: string; href?: string; file?: FileId }
interface TerminalResult { lines: TerminalLine[]; action?: 'clear' | 'exit'; file?: FileId }
interface TerminalContext { lang: Lang; profile: Profile; repos: Repo[]; live: LiveState | null; history: string[] }

// A finite set of portfolio commands; input is never evaluated or sent to a shell.
export function runTerminalCommand(input: string, context: TerminalContext): TerminalResult {
  const pt = context.lang === 'pt';
  const clean = input.trim().replace(/^\//, '');
  const [raw = '', ...args] = clean.split(/\s+/);
  const command = raw.toLowerCase();
  const text = (value: string): TerminalResult => ({ lines: [{ text: value }] });
  const file = (name: string) => files.find(item => item.name.toLowerCase() === name.toLowerCase() || item.id === name.toLowerCase());
  switch (command) {
    case 'help': return text(pt
      ? 'whoami / about   Sobre mim\nprojects         Repositórios do GitHub\nstack            Tecnologias\ncontact          Onde me encontrar\nnow              Discord e música agora\nls               Listar documentos\ncat README.md    Ler um documento no terminal\nopen projects    Ir para a página de projetos\npwd / date       Diretório e data\necho <texto>     Escrever no terminal\nhistory          Comandos desta sessão\nclear            Limpar a tela\nexit             Fechar terminal\n\n↑ ↓ histórico · Tab completa · Ctrl+L limpa'
      : 'whoami / about   About me\nprojects         GitHub repositories\nstack            Technologies\ncontact          Where to find me\nnow              Discord and music now\nls               List documents\ncat README.md    Read a document in the terminal\nopen projects    Go to the projects page\npwd / date       Directory and date\necho <text>      Print text\nhistory          Commands this session\nclear            Clear the screen\nexit             Close terminal\n\n↑ ↓ history · Tab completes · Ctrl+L clears');
    case 'whoami':
    case 'about': return text(pt ? 'Ygor / Full Stack\nTenho 17 anos e sou desenvolvedor Full Stack.\nGosto de jogos, filmes e anime. Música sempre por perto.\n\ncat README.md — mais sobre mim.' : 'Ygor / Full Stack\nI am 17 and a Full Stack developer.\nGames, movies, anime, and music while I code.\n\ncat README.md — more about me.');
    case 'stack': return text([...stackNames].join(' · '));
    case 'projects': return { lines: context.repos.length ? context.repos.map(repo => ({ text: `${repo.name}  /  ${repoLanguages(repo).join(', ') || 'Code'}  /  ☆ ${repo.stars}\n${repo.description || ''}`, href: safeUrl(repo.url, true) })) : [{ text: pt ? 'Projetos ainda não carregaram. Abrir página de projetos.' : 'Projects have not loaded yet. Open the projects page.', file: 'projects' }] };
    case 'contact': return { lines: Object.entries(context.profile.links).flatMap<TerminalLine>(([label, url]) => { const href = safeUrl(url, true); return href ? [{ text: `${label}  ${href}`, href }] : []; }).concat([{ text: pt ? 'Abrir página de contato' : 'Open contact page', file: 'links' }]) };
    case 'now': return text(context.live?.nowPlaying?.isPlaying ? `♫ ${context.live.nowPlaying.track}\n${context.live.nowPlaying.artist}\n${context.live.nowPlaying.album}` : context.live ? `Discord / ${context.live.discord.displayName || context.profile.name}\n${context.live.discord.status}` : pt ? 'Presença indisponível no momento.' : 'Presence is unavailable right now.');
    case 'ls': return { lines: files.map(item => ({ text: item.name, file: item.id })) };
    case 'cat': {
      const document = file(args.join(' '));
      return document ? { lines: [{ text: `${pt ? 'Abrir' : 'Open'} ${document.name}`, file: document.id }] } : text(pt ? 'Arquivo não encontrado. Use ls para listar.' : 'File not found. Use ls to list documents.');
    }
    case 'open': {
      const document = file(args.join(' '));
      return document ? { lines: [], file: document.id } : text(pt ? 'Use open README.md, open projects ou open links.' : 'Use open README.md, open projects or open links.');
    }
    case 'pwd': return text('/home/ygor/portfolio');
    case 'date': return text(new Date().toLocaleString(pt ? 'pt-BR' : 'en-US', { dateStyle: 'full', timeStyle: 'short' }));
    case 'echo': return text(clean.slice(raw.length).trimStart());
    case 'history': return text(context.history.map((entry, index) => `${String(index + 1).padStart(2, ' ')}  ${entry}`).join('\n'));
    case 'clear': return { lines: [], action: 'clear' };
    case 'exit': return { lines: [], action: 'exit' };
    default: return text(pt ? `Comando não encontrado: ${raw}\nDigite help para ver os comandos.` : `Command not found: ${raw}\nType help to see commands.`);
  }
}
