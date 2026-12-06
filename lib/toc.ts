import GithubSlugger from 'github-slugger';

/**
 * MDX 本文から見出しを抽出してページ内目次を作る。
 * id の付け方は rehype-slug（github-slugger）と同じなので、
 * 本文側の見出しとアンカーが一致する。
 */

export type TocItem = {
  depth: 2 | 3;
  text: string;
  id: string;
};

const HEADING = /^(#{2,3})\s+(.+?)\s*$/;
const FENCE = /^\s*(```|~~~)/;

/** Markdown の強調記号やリンク記法を落として、目次に出す文字列にする */
function toPlainText(markdown: string): string {
  return markdown
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .trim();
}

export function extractToc(mdx: string): TocItem[] {
  const slugger = new GithubSlugger();
  const items: TocItem[] = [];
  let insideFence = false;

  for (const line of mdx.split(/\r?\n/)) {
    if (FENCE.test(line)) {
      insideFence = !insideFence;
      continue;
    }
    if (insideFence) continue;

    const match = HEADING.exec(line);
    if (!match) continue;

    const depth = match[1].length as 2 | 3;
    const text = toPlainText(match[2]);
    items.push({ depth, text, id: slugger.slug(text) });
  }

  return items;
}
