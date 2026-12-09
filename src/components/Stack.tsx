import {
  siDart, siTypescript, siJavascript, siCplusplus, siKotlin, siGo, siLua,
  siPython, siRust, siFlutter, siNextdotjs, siReact, siSvelte, siAngular,
  siNodedotjs, siMongodb, siPostgresql, siDocker, siLinux, siGit, siGithubactions,
  siC, siCmake, siHtml5, siCss, siSwift, siPhp, siRuby,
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

const languageIcons = new Map<string, typeof siDart>([
  ...stacks,
  ['C', siC], ['CMake', siCmake], ['Dockerfile', siDocker], ['HTML', siHtml5],
  ['CSS', siCss], ['Swift', siSwift], ['PHP', siPhp], ['Ruby', siRuby],
]);

export const hasLanguageIcon = (name: string) => languageIcons.has(name);

export function LanguageIcon({ name }: { name: string }) {
  const icon = languageIcons.get(name);
  if (!icon) return null;
  return <svg viewBox="0 0 24 24" width="18" height="18" color={`#${icon.hex === '000000' ? 'd8d8d8' : icon.hex}`} fill="currentColor" aria-hidden="true"><path d={icon.path} /></svg>;
}

export function Stack({ names }: { names: string[] }) {
  return <div className="stack-row" role="list" aria-label="Stack">{names.map(name => {
    const item = stacks.find(([label]) => label === name);
    if (!item) return null;
    return <span role="listitem" key={name}><Hint content={name}><button type="button" className="stack-icon" aria-label={name}>
      <svg viewBox="0 0 24 24" width={23} height={23} fill="currentColor" aria-hidden="true"><path d={item[1].path} /></svg>
    </button></Hint></span>;
  })}</div>;
}
