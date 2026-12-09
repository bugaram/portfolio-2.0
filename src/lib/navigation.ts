import type { FileId } from '../types';

export type Page = 'home' | 'projects' | 'contact' | 'notes' | 'media';
export const pagePaths: Record<Page, string> = { home: '/', projects: '/projetos', contact: '/contato', notes: '/notas', media: '/midia' };
export const filePages: Record<FileId, Page> = { readme: 'home', projects: 'projects', links: 'contact', notes: 'notes', media: 'media' };
export function currentPage(): Page {
  return (Object.entries(pagePaths) as [Page, string][]).find(([, path]) => path === window.location.pathname.replace(/\/$/, '') || (path === '/' && window.location.pathname === '/'))?.[0] ?? 'home';
}
