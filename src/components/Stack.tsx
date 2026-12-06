import {
  siDart, siTypescript, siJavascript, siCplusplus, siKotlin, siGo, siLua,
  siPython, siRust, siFlutter, siNextdotjs, siReact, siSvelte, siAngular,
  siNodedotjs, siMongodb, siPostgresql, siDocker, siLinux, siGit, siGithubactions,
} from 'simple-icons';
import { Hint } from './ui/tooltip';

// Same technologies and order as bugaram/portfolio's LanguageCinema component.
const stacks = [
  ['Dart', siDart], ['TypeScript', siTypescript], ['JavaScript', siJavascript],
  ['C++', siCplusplus], ['Kotlin', siKotlin], ['Go', siGo], ['Lua', siLua],
  ['Python', siPython], ['Rust', siRust], ['Flutter', siFlutter],
  ['Next.js', siNextdotjs], ['React', siReact], ['Svelte', siSvelte],
  ['Angular', siAngular], ['Node.js', siNodedotjs], ['MongoDB', siMongodb],
  ['Postgres', siPostgresql], ['Docker', siDocker], ['Linux', siLinux],
  ['Git', siGit], ['GitHub Actions', siGithubactions],
] as const;

export const stackNames = new Set<string>(stacks.map(([name]) => name));

export function Stack({ names }: { names: string[] }) {
  return <div className="stack-row" role="list" aria-label="Stack">{names.map(name => {
    const item = stacks.find(([label]) => label === name);
    if (!item) return null;
    return <span role="listitem" key={name}><Hint content={name}><button type="button" className="stack-icon" aria-label={name}>
      <svg viewBox="0 0 24 24" width={23} height={23} fill="currentColor" aria-hidden="true"><path d={item[1].path} /></svg>
    </button></Hint></span>;
  })}</div>;
}
