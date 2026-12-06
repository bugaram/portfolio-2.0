import type { FileId, Lang } from '../types';

export const files: { id: FileId; name: string; description: [string, string] }[] = [
  { id: 'readme', name: 'README.md', description: ['Sobre mim', 'About me'] },
  { id: 'projects', name: 'projects.md', description: ['O que estou construindo', 'What I am building'] },
  { id: 'notes', name: 'notes.md', description: ['Notas e pensamentos', 'Notes and thoughts'] },
  { id: 'media', name: 'media.md', description: ['Vídeos, música e imagens', 'Videos, music and images'] },
  { id: 'links', name: 'links.md', description: ['Onde me encontrar', 'Where to find me'] },
];

export const primaryFiles = files.filter(file => file.id !== 'notes' && file.id !== 'media');

export function storageRead(key: string, fallback: string) {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}

export function documentKey(id: FileId, lang: Lang) { return `directory.document.v1.${lang}.${id}`; }
