import { useRef } from 'react';
import { IconArrowUpRight as ArrowUpRight, IconBraces as BracketsCurly, IconX as X } from '@tabler/icons-react';
import type { Lang, Profile } from '../types';
import { safeUrl } from '../lib/urls';
import ContributionCalendar from './ContributionCalendar';
import './home-refresh.css';

const stackGroups = [
  { title: ['Linguagens', 'Languages'], names: ['Dart', 'TypeScript', 'JavaScript', 'C++', 'Kotlin', 'Go', 'Lua', 'Python', 'Rust'] },
  { title: ['Interfaces', 'Interfaces'], names: ['Flutter', 'Next.js', 'React', 'Svelte', 'Angular'] },
  { title: ['Backend e ferramentas', 'Backend and tools'], names: ['Node.js', 'MongoDB', 'Postgres', 'Docker', 'Linux', 'Git', 'GitHub Actions'] },
];

export default function Home({ lang, profile }: { lang: Lang; profile: Profile }) {
  const pt = lang === 'pt';
  const stack = useRef<HTMLDialogElement>(null);
  const label = pt ? 'Tecnologias' : 'Tech stack';
  return <>
    <header className="github-intro">
      <div className="github-byline">
        <span className="github-portrait">
          <img src={safeUrl(profile.avatarUrl, true) || '/media/avatar.jpg'} alt="" />
          <span aria-hidden="true">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
              <path d="M9 18c-4.51 2-5-2-7-2" />
            </svg>
          </span>
        </span>
        <div><h1>{profile.name}</h1>{profile.github && <a href={`https://github.com/${encodeURIComponent(profile.github)}`} target="_blank" rel="noreferrer">@{profile.github}</a>}</div>
      </div>
      <p>{pt ? 'Sou desenvolvedor full stack. Este é meu ano em código.' : 'I’m a full-stack developer. This is my year in code.'}</p>
    </header>
    <ContributionCalendar lang={lang} />
    <button className="stack-trigger" aria-haspopup="dialog" onClick={() => stack.current?.showModal()}><BracketsCurly size={18} /><strong>{label}</strong><span>{stackGroups.reduce((n,g) => n + g.names.length, 0)}</span><ArrowUpRight size={14} /></button>
    <dialog ref={stack} className="profile-stack stack-sheet" aria-labelledby="stack-title" onClick={e => { if (e.target === e.currentTarget) stack.current?.close(); }}>
      <div><header><h2 id="stack-title">{label}</h2><button autoFocus aria-label={pt ? 'Fechar' : 'Close'} onClick={() => stack.current?.close()}><X size={18} /></button></header>
      <dl>{stackGroups.map(group => <div key={group.title[0]}><dt>{group.title[pt ? 0 : 1]}</dt><dd>{group.names.join(' · ')}</dd></div>)}</dl>
      </div></dialog>
  </>;
}
