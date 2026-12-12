import {
  siDart, siTypescript, siJavascript, siCplusplus, siKotlin, siGo, siLua,
  siPython, siRust, siFlutter, siNextdotjs, siReact, siSvelte, siAngular,
  siNodedotjs, siMongodb, siPostgresql, siDocker, siLinux, siGit, siGithubactions,
  siC, siCmake, siHtml5, siCss, siSwift, siPhp, siRuby,
} from 'simple-icons';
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
