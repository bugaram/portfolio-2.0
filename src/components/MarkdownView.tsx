import { useMemo } from 'react';
import Markdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ArrowUpRight, Code, GitBranch, Star } from '@phosphor-icons/react';
import type { FileId, Lang, Profile, Repo } from '../types';
import { MarkdownMedia } from './Media';
import { Stack, stackNames } from './Stack';
import { mediaKind } from '../lib/media';
import remarkMedia from '../lib/remarkMedia';
import { safeUrl } from '../lib/urls';

function Projects({ repos, lang }: { repos: Repo[]; lang: Lang }) {
  return <div className="repo-grid">{repos.length ? repos.map(repo => <a className="repo" href={safeUrl(repo.url, true)} target="_blank" rel="noreferrer" key={repo.name}><span className="repo-title"><GitBranch size={16} /><strong>{repo.name}</strong><ArrowUpRight size={14} /></span><span className="repo-description">{repo.description || (lang === 'pt' ? 'Um projeto do meu GitHub.' : 'A project from my GitHub.')}</span><span className="repo-meta"><span><i className="tiny-dot" />{repo.language || 'Repository'}</span><span><Star size={12} />{repo.stars}</span></span></a>) : <div className="repo-empty"><Code size={20} /><span>{lang === 'pt' ? 'Os projetos públicos do GitHub aparecem aqui quando disponíveis.' : 'Public GitHub projects appear here when available.'}</span></div>}</div>;
}

export function MarkdownView({ source, lang, fileId, openFile, repos, profile }: { source: string; lang: Lang; fileId: FileId; openFile: (id: FileId) => void; repos: Repo[]; profile: Profile }) {
  // Stable renderer types preserve media and tooltips when presence refreshes.
  const components = useMemo<Components>(() => ({
    hr: () => <hr />,
    p: ({ node, children }) => {
      const items = node?.children.filter(child => child.type !== 'text' || child.value.trim());
      const names = items?.map(child => child.type === 'element' && child.tagName === 'code' && child.children[0]?.type === 'text' ? child.children[0].value : '');
      if (fileId === 'readme' && names?.length && names.every(name => stackNames.has(name))) return <Stack names={names} />;
      return <p>{children}</p>;
    },
    img: ({ src, alt, title }) => <MarkdownMedia src={src} alt={alt} title={title} />,
    a: ({ href, children, title }) => {
      if (href && mediaKind(href, title)) return <MarkdownMedia src={href} alt={typeof children === 'string' ? children : undefined} title={title} />;
      const localFile = href?.match(/^(?:\.\/)?(README|projects|notes|media|links)\.md$/i);
      if (localFile) {
        const id = localFile[1].toLowerCase() === 'readme' ? 'readme' : localFile[1].toLowerCase() as FileId;
        return <button className="md-file-link" onClick={() => openFile(id)}>{children}<ArrowUpRight size={12} /></button>;
      }
      const resolved = safeUrl(href === 'profile:github' ? profile.links.github : href === 'profile:discord' ? profile.links.discord : href);
      // Private protocols never become clickable URLs. Profile links resolve server-side config.
      return resolved ? <a href={resolved} target={resolved.startsWith('#') ? undefined : '_blank'} rel="noreferrer">{children}{!resolved.startsWith('#') && <ArrowUpRight size={11} />}</a> : <span className="unavailable-link">{children}</span>;
    },
  }), [fileId, lang, openFile, profile.links.github, profile.links.discord]);
  return <article className={`markdown markdown-${fileId}`} aria-label={lang === 'pt' ? 'Documento Markdown renderizado' : 'Rendered Markdown document'}>
    <Markdown skipHtml remarkPlugins={[remarkGfm, remarkMedia]} components={components} urlTransform={(url, key) => key === 'href' && ['profile:github', 'profile:discord'].includes(url) ? url : safeUrl(url, key === 'src') || ''}>{source}</Markdown>
    {fileId === 'projects' && <Projects repos={repos} lang={lang} />}
  </article>;
}
