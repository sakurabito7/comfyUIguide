/**
 * public/assets/*-flow-ja.svg を解析し、すべての図のノード定義を
 * generated/diagram-nodes.json へ書き出す。
 *
 * この JSON が「図のノード」の唯一の情報源になり、以下がすべてここから生成される。
 *   - 各全体像ページのノード一覧（狭い画面・支援技術向け）
 *   - 詳細ページの現在位置表示（MiniLocator）
 *   - リンク切れ検査（lib/content.ts とテスト）
 *
 * 図のIDはファイル名から決まる。basics-flow-ja.svg なら "basics"。
 * SVG にノードを1つ追加すれば、上記すべてに自動反映される。
 */
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const ASSETS_DIR = join(ROOT, 'public', 'assets');
export const OUT_PATH = join(ROOT, 'generated', 'diagram-nodes.json');

const FILE_PATTERN = /^(.+)-flow-ja\.svg$/;
// lib/schema.ts の SECTIONS と同じ値（tests/lib.test.ts が一致を検査する）
export const SECTIONS = new Set([
  'overview',
  'graph',
  'execution',
  'files',
  'loader',
  'conditioning',
  'latent',
  'sampler',
  'output',
  'noise',
  'guidance',
  'schedule',
  'change-model',
  'change-conditioning',
  'change-latent',
  'post-process',
  'model-family',
  // 外部サイト（図は無いが、語彙は lib/schema.ts の SECTIONS とそろえる）
  'workflow-sources',
  'model-sites',
]);

function attrs(tagSource) {
  const result = {};
  const re = /([a-zA-Z][\w:-]*)="([^"]*)"/g;
  let m;
  while ((m = re.exec(tagSource))) result[m[1]] = m[2];
  return result;
}

function decodeXml(text) {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

/**
 * SVG文字列から1枚ぶんの図の定義を作る。
 *
 * @param svg SVGの中身
 * @param diagramId ファイル名から決まる図のID
 */
export function parseDiagram(svg, diagramId = 'basics') {
  const viewBoxMatch = svg.match(/viewBox="([\d.\s-]+)"/);
  if (!viewBoxMatch) throw new Error(`[${diagramId}] viewBox属性が見つかりません`);
  const [minX, minY, width, height] = viewBoxMatch[1].trim().split(/\s+/).map(Number);

  const nodes = [];
  const anchorRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/g;
  let match;
  while ((match = anchorRe.exec(svg))) {
    const a = attrs(match[1]);
    const inner = match[2];
    const where = `[${diagramId}] ${match[1].trim().slice(0, 90)}`;

    const missing = ['href', 'data-node-id', 'data-section', 'data-flow-order'].filter(
      (key) => !a[key],
    );
    if (missing.length > 0) {
      throw new Error(`SVGの <a> に必須属性がありません: ${missing.join(', ')}\n  ${where}`);
    }

    const slug = a['data-slug'] ?? null;
    const diagramRef = a['data-diagram'] ?? null;
    if (Boolean(slug) === Boolean(diagramRef)) {
      throw new Error(
        `SVGの <a> には data-slug（記事へ）か data-diagram（別の図へ）のどちらか一方が必要です\n  ${where}`,
      );
    }

    const href = a.href;
    if (slug && href !== `/topics/${slug}`) {
      throw new Error(
        `記事へのリンクは /topics/{slug} 形式に統一してください: href="${href}" / data-slug="${slug}"\n  ${where}`,
      );
    }
    if (diagramRef && !href.startsWith('/')) {
      throw new Error(`図へのリンクは絶対パスにしてください: href="${href}"\n  ${where}`);
    }
    if (!SECTIONS.has(a['data-section'])) {
      throw new Error(
        `data-section が不正です: "${a['data-section']}"（許可値: ${[...SECTIONS].join(', ')}）\n  ${where}`,
      );
    }

    const rect = inner.match(/<rect\b[^>]*>/);
    if (!rect) throw new Error(`ノード ${a['data-node-id']} に <rect> がありません（${diagramId}）`);
    const r = attrs(rect[0]);

    const texts = [
      ...inner.matchAll(/<text\b[^>]*class="(node-title|node-sub)"[^>]*>([\s\S]*?)<\/text>/g),
    ];
    const pick = (cls) => {
      const found = texts.find((t) => t[1] === cls);
      return found ? decodeXml(found[2]).trim() : '';
    };

    // 見出しは通常 <text class="node-title"> から取るが、
    // 見た目の都合で別のクラスを使うノードは data-node-title で明示できる。
    const title = a['data-node-title'] ?? pick('node-title');
    const subtitle = a['data-node-sub'] ?? pick('node-sub');
    if (!title) {
      throw new Error(
        `ノード ${a['data-node-id']} に見出しがありません（${diagramId}）。` +
          '<text class="node-title"> を置くか、<a> に data-node-title を指定してください。',
      );
    }

    nodes.push({
      diagramId,
      nodeId: a['data-node-id'],
      kind: slug ? 'topic' : 'diagram',
      slug,
      diagramRef,
      href,
      section: a['data-section'],
      flowOrder: Number(a['data-flow-order']),
      ariaLabel: a['aria-label'] ?? '',
      title,
      subtitle,
      bbox: {
        x: Number(r.x),
        y: Number(r.y),
        width: Number(r.width),
        height: Number(r.height),
        rx: Number(r.rx ?? 0),
      },
    });
  }

  if (nodes.length === 0) {
    throw new Error(`[${diagramId}] SVGからノードを1つも抽出できませんでした`);
  }

  // nodeId の重複と flowOrder の欠番・重複を検出する
  const seenIds = new Set();
  const seenOrders = new Set();
  for (const n of nodes) {
    if (seenIds.has(n.nodeId)) {
      throw new Error(`[${diagramId}] data-node-id が重複しています: ${n.nodeId}`);
    }
    seenIds.add(n.nodeId);
    if (!Number.isInteger(n.flowOrder) || n.flowOrder < 1) {
      throw new Error(`[${diagramId}] data-flow-order が不正です: ${n.nodeId} = ${n.flowOrder}`);
    }
    if (seenOrders.has(n.flowOrder)) {
      throw new Error(`[${diagramId}] data-flow-order が重複しています: ${n.flowOrder} (${n.nodeId})`);
    }
    seenOrders.add(n.flowOrder);
  }
  for (let i = 1; i <= nodes.length; i += 1) {
    if (!seenOrders.has(i)) throw new Error(`[${diagramId}] data-flow-order に欠番があります: ${i}`);
  }

  nodes.sort((a, b) => a.flowOrder - b.flowOrder);

  // リンクではない背景の箱（応用の図で灰色に描く、基本ワークフローのままのノード）。
  // 小さな地図（MiniLocator）で、リンクの箱がワークフローのどこにあるかを見せるのに使う
  const backdrop = [...svg.matchAll(/<rect\s[^>]*class="node node-base"[^>]*>/g)].map((m) => {
    const r = attrs(m[0]);
    return {
      x: Number(r.x),
      y: Number(r.y),
      width: Number(r.width),
      height: Number(r.height),
      rx: Number(r.rx ?? 0),
    };
  });

  return {
    id: diagramId,
    source: `public/assets/${diagramId}-flow-ja.svg`,
    viewBox: { minX, minY, width, height },
    nodes,
    backdrop,
  };
}

/** public/assets 配下のすべての図を読み込む */
export function loadDiagrams() {
  // 図は段階的に増やすため、まだ1枚も無い状態も許す（空の一覧を出力する）
  const files = existsSync(ASSETS_DIR)
    ? readdirSync(ASSETS_DIR)
        .filter((file) => FILE_PATTERN.test(file))
        .sort()
    : [];

  const diagrams = {};
  for (const file of files) {
    const id = FILE_PATTERN.exec(file)[1];
    diagrams[id] = parseDiagram(readFileSync(join(ASSETS_DIR, file), 'utf8'), id);
  }
  return { diagrams };
}

function main() {
  const data = loadDiagrams();
  mkdirSync(dirname(OUT_PATH), { recursive: true });
  writeFileSync(OUT_PATH, `${JSON.stringify(data, null, 2)}\n`, 'utf8');

  const summary = Object.values(data.diagrams)
    .map((d) => {
      const topics = new Set(d.nodes.filter((n) => n.kind === 'topic').map((n) => n.slug));
      const links = d.nodes.filter((n) => n.kind === 'diagram').length;
      return `  ${d.id}: ノード${d.nodes.length}件 / 参照slug${topics.size}件 / 図へのリンク${links}件`;
    })
    .join('\n');
  console.log(`[extract-diagram-nodes] 図 ${Object.keys(data.diagrams).length} 枚\n${summary}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
