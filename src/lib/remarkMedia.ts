import type { Parent, Paragraph, PhrasingContent, Root } from 'mdast';
import { mediaKind } from './media';
import type { MediaKind } from './media';

function kindOf(node: PhrasingContent): MediaKind | null {
  if (node.type === 'image') return mediaKind(node.url, node.title) || 'image';
  return node.type === 'link' ? mediaKind(node.url, node.title) : null;
}

function splitParagraph(node: Paragraph): Paragraph[] {
  const blocks: Paragraph[] = [];
  let children: PhrasingContent[] = [];
  let kind: MediaKind | null = null;
  function flush() {
    if (children.some(child => child.type !== 'text' || child.value.trim())) {
      blocks.push({ type: 'paragraph', children, ...(kind ? { data: { hName: 'div', hProperties: { className: ['media-grid'], 'data-media-kind': kind } } } : {}) });
    }
    children = [];
  }
  for (const child of node.children) {
    const whitespace = child.type === 'text' && !child.value.trim();
    const nextKind: MediaKind | null = whitespace ? kind : kindOf(child);
    if (nextKind !== kind) flush();
    kind = nextKind;
    children.push(child);
  }
  flush();
  return blocks;
}

// Group neighbouring media, preserving text and reading order, in every container.
export default function remarkMedia() {
  return (tree: Root) => {
    function walk(parent: Parent) {
      const result: Parent['children'] = [];
      for (const node of parent.children) {
        if ('children' in node) walk(node as Parent);
        const blocks = node.type === 'paragraph' ? splitParagraph(node) : [node];
        for (const block of blocks) {
          const previous = result[result.length - 1];
          if (block.type === 'paragraph' && block.data?.hName === 'div' && previous?.type === 'paragraph' && previous.data?.hName === 'div' && block.data.hProperties?.['data-media-kind'] === previous.data.hProperties?.['data-media-kind']) {
            previous.children.push({ type: 'text', value: '\n' }, ...block.children);
          } else result.push(block);
        }
      }
      parent.children = result;
    }
    walk(tree);
  };
}
