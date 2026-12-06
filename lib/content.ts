import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  SECTION_ORDER,
  frontMatterSchema,
  type Category,
  type FrontMatter,
  type Section,
} from '@/lib/schema';
import {
  allNodes,
  findNodeById,
  getDiagramIds,
  getNodesBySlug,
  type DiagramNode,
} from '@/lib/diagram';
import { DIAGRAMS, getDiagramMeta } from '@/data/diagrams';
import { getSocketType, parseSocket } from '@/data/socket-types';
import { PLANNED_DIAGRAMS, PLANNED_TOPICS, PLANNED_TOPIC_MAP, type PlannedTopic } from '@/data/planned';
import { collectPrerequisiteChain, detectCycles, invertEdges } from '@/lib/graph';

/**
 * content/topics/*.mdx の読み込み・検証・索引化。
 *
 * 重要: このモジュールはビルド時（SSG）に評価される。メタデータ不備があれば
 * ここで例外を投げるため、`next build` がそのまま失敗する。
 * 記事を1本追加するだけで、ナビ・関連記事・前後ページ・検索・サイトマップに反映される。
 */

export const CONTENT_DIR = path.join(process.cwd(), 'content', 'topics');

/** lastReviewed がこの日数より古い記事を「要再確認」として報告する */
export const REVIEW_STALE_DAYS = 180;

export type Topic = FrontMatter & {
  /** MDX 本文（Front Matter を除いた部分） */
  body: string;
  /** 診断メッセージ用の相対パス */
  filePath: string;
};

export type TopicSummary = Pick<
  Topic,
  | 'slug'
  | 'title'
  | 'englishTitle'
  | 'summary'
  | 'section'
  | 'category'
  | 'kind'
  | 'level'
  | 'order'
  | 'estimatedMinutes'
  | 'status'
  | 'tags'
>;

export class ContentValidationError extends Error {
  constructor(public readonly problems: string[]) {
    super(
      `コンテンツ検証に失敗しました（${problems.length}件）:\n` +
        problems.map((p) => `  - ${p}`).join('\n'),
    );
    this.name = 'ContentValidationError';
  }
}

function readTopicFiles(): { file: string; raw: string }[] {
  if (!fs.existsSync(CONTENT_DIR)) {
    throw new ContentValidationError([`記事ディレクトリがありません: ${CONTENT_DIR}`]);
  }
  return fs
    .readdirSync(CONTENT_DIR)
    .filter((file) => file.endsWith('.mdx'))
    .sort()
    .map((file) => ({
      file,
      raw: fs.readFileSync(path.join(CONTENT_DIR, file), 'utf8'),
    }));
}

function parseTopics(): { topics: Topic[]; problems: string[] } {
  const problems: string[] = [];
  const topics: Topic[] = [];

  for (const { file, raw } of readTopicFiles()) {
    const relative = `content/topics/${file}`;
    const { data, content } = matter(raw);
    const parsed = frontMatterSchema.safeParse(data);

    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path.join('.') || '(ルート)';
        problems.push(`${relative}: Front Matter "${field}" ${issue.message}`);
      }
      continue;
    }

    const expectedFile = `${parsed.data.slug}.mdx`;
    if (file !== expectedFile) {
      problems.push(
        `${relative}: ファイル名と slug が一致していません（期待: ${expectedFile}）`,
      );
    }
    if (content.trim().length === 0) {
      problems.push(`${relative}: 本文が空です`);
    }

    topics.push({ ...parsed.data, body: content, filePath: relative });
  }

  return { topics, problems };
}

function validateTopics(topics: Topic[], problems: string[]): void {
  const bySlug = new Map<string, Topic>();
  for (const topic of topics) {
    if (bySlug.has(topic.slug)) {
      problems.push(
        `slug が重複しています: "${topic.slug}"（${bySlug.get(topic.slug)?.filePath} と ${topic.filePath}）`,
      );
      continue;
    }
    bySlug.set(topic.slug, topic);
  }

  // カテゴリ内で order が衝突していないか（前後ナビの順序が決まらなくなる）
  const orderSeen = new Map<string, Topic>();
  for (const topic of topics) {
    const key = `${topic.category}#${topic.order}`;
    const duplicate = orderSeen.get(key);
    if (duplicate) {
      problems.push(
        `order が重複しています: category=${topic.category} order=${topic.order}（${duplicate.slug} と ${topic.slug}）`,
      );
    } else {
      orderSeen.set(key, topic);
    }
  }

  // 参照切れ検査（存在しない関連記事・前提知識）
  for (const topic of topics) {
    for (const [field, refs] of [
      ['prerequisites', topic.prerequisites],
      ['related', topic.related],
    ] as const) {
      for (const ref of refs) {
        if (ref === topic.slug) {
          problems.push(`${topic.filePath}: ${field} が自分自身を参照しています`);
        } else if (!bySlug.has(ref)) {
          problems.push(
            `${topic.filePath}: ${field} の参照先が存在しません → "${ref}"`,
          );
        }
      }
    }

    // ソケットの型は data/socket-types.ts に定義されたものだけを使う
    for (const [field, sockets] of [
      ['inputs', topic.inputs],
      ['outputs', topic.outputs],
    ] as const) {
      for (const socket of sockets) {
        const { type } = parseSocket(socket);
        if (!getSocketType(type)) {
          problems.push(
            `${topic.filePath}: ${field} の型 "${type}" は data/socket-types.ts に定義されていません`,
          );
        }
      }
    }

    // ノード記事と概念記事の区別（ノード記事は内部名と入出力を必ず持つ）
    if (topic.kind === 'node' && !topic.nodeClass) {
      problems.push(`${topic.filePath}: kind=node の記事には nodeClass（ComfyUI 内部のノード名）が必要です`);
    }
    if (topic.kind === 'node' && topic.outputs.length === 0 && topic.section !== 'output') {
      problems.push(`${topic.filePath}: kind=node の記事には outputs が必要です（出力ノードを除く）`);
    }
    if ((topic.category === 'recipes') !== (topic.changes !== null)) {
      problems.push(
        `${topic.filePath}: changes は応用（recipes）の記事にだけ書きます（category=${topic.category}, changes=${topic.changes}）`,
      );
    }

    // 図のノード参照（どの図のノードでもよい）
    if (topic.diagramNode) {
      const node = findNodeById(topic.diagramNode);
      if (!node) {
        problems.push(
          `${topic.filePath}: diagramNode "${topic.diagramNode}" はどの図にも存在しません`,
        );
      } else if (node.slug !== topic.slug) {
        problems.push(
          `${topic.filePath}: diagramNode "${topic.diagramNode}"（${node.diagramId}の図）のリンク先は /topics/${node.slug} で、この記事と一致しません`,
        );
      }
    }
  }

  // 前提知識の循環検出
  const edges = new Map<string, string[]>(
    topics.map((topic) => [topic.slug, topic.prerequisites.filter((p) => bySlug.has(p))]),
  );
  for (const cycle of detectCycles(edges)) {
    problems.push(`前提知識が循環しています: ${cycle.join(' → ')}`);
  }

  validateDiagrams(bySlug, problems);
}

/**
 * 図そのものの整合性を検査する。
 *   - 図からリンクされている記事が存在し、公開されているか
 *   - 図から図へのリンク先が実在するか
 *   - SVG と data/diagrams.ts のレジストリが1対1で対応しているか
 */
function validateDiagrams(bySlug: Map<string, Topic>, problems: string[]): void {
  for (const node of allNodes()) {
    const where = `${node.diagramId}の図 / ${node.nodeId}`;

    if (node.kind === 'topic') {
      const topic = node.slug ? bySlug.get(node.slug) : undefined;
      // 予定の記事（data/planned.ts）は、まだ書いていなくてもリンクしてよい（準備中ページが出る）
      if (!topic && node.slug && PLANNED_TOPIC_MAP.has(node.slug)) continue;
      if (!topic) {
        problems.push(
          `${where}: リンク先に記事がありません → /topics/${node.slug}（content/topics/${node.slug}.mdx を作成してください）`,
        );
      } else if (topic.status !== 'published') {
        problems.push(`${where}: リンク先の記事が未公開です → ${node.slug}（status=${topic.status}）`);
      }
      continue;
    }

    // 図から図へのリンク。予定の図（まだ SVG が無い）へのリンクも、ページが一致していれば許す
    const target = node.diagramRef
      ? (getDiagramMeta(node.diagramRef) ?? PLANNED_DIAGRAMS.find((d) => d.id === node.diagramRef))
      : undefined;
    if (!target) {
      problems.push(`${where}: リンク先の図がありません → "${node.diagramRef}"`);
    } else if (node.href !== target.page) {
      problems.push(
        `${where}: href="${node.href}" は図 "${target.id}" のページ（${target.page}）と一致しません`,
      );
    }
  }

  // SVG とレジストリの対応
  const svgIds = new Set(getDiagramIds());
  for (const meta of DIAGRAMS) {
    if (!svgIds.has(meta.id)) {
      problems.push(
        `data/diagrams.ts に登録された図のSVGがありません: public/assets/${meta.id}-flow-ja.svg`,
      );
    }
    for (const parent of meta.parents) {
      if (!getDiagramMeta(parent)) {
        problems.push(`data/diagrams.ts: 図 "${meta.id}" の parents に未登録のID "${parent}" があります`);
      }
    }
  }
  for (const id of svgIds) {
    if (!getDiagramMeta(id)) {
      problems.push(
        `public/assets/${id}-flow-ja.svg が data/diagrams.ts に登録されていません`,
      );
    }
  }
}

let cache: TopicIndex | null = null;

export type TopicIndex = {
  topics: Topic[];
  bySlug: Map<string, Topic>;
  /** 公開済みのみ（ナビ・検索・一覧で使う） */
  published: Topic[];
  warnings: string[];
};

function buildIndex(): TopicIndex {
  const { topics, problems } = parseTopics();
  validateTopics(topics, problems);
  if (problems.length > 0) throw new ContentValidationError(problems);

  topics.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));

  const warnings: string[] = [];
  const staleBefore = Date.now() - REVIEW_STALE_DAYS * 24 * 60 * 60 * 1000;
  for (const topic of topics) {
    if (Date.parse(topic.lastReviewed) < staleBefore) {
      warnings.push(
        `${topic.filePath}: lastReviewed が ${REVIEW_STALE_DAYS} 日より古いため内容の再確認が必要です（${topic.lastReviewed}）`,
      );
    }
    if (topic.status !== 'published') {
      warnings.push(`${topic.filePath}: status=${topic.status}（一覧・検索から除外されます）`);
    }
  }

  return {
    topics,
    bySlug: new Map(topics.map((t) => [t.slug, t])),
    published: topics.filter((t) => t.status === 'published'),
    warnings,
  };
}

export function getTopicIndex(): TopicIndex {
  // 開発中は MDX を編集したらすぐ反映されるよう毎回読み直す。
  // キャッシュしてしまうと、記事を直してもサーバーを再起動するまで古いままになる。
  if (process.env.NODE_ENV !== 'production') return buildIndex();
  if (!cache) cache = buildIndex();
  return cache;
}

/** テスト用。キャッシュを捨てて読み直す */
export function resetTopicIndexCache(): void {
  cache = null;
}

export function getAllTopics(): Topic[] {
  return getTopicIndex().topics;
}

export function getPublishedTopics(): Topic[] {
  return getTopicIndex().published;
}

export function getTopicSlugs(): string[] {
  return getTopicIndex().topics.map((t) => t.slug);
}

export function getTopic(slug: string): Topic | undefined {
  return getTopicIndex().bySlug.get(slug);
}

export function getTopicOrThrow(slug: string): Topic {
  const topic = getTopic(slug);
  if (!topic) throw new Error(`記事が見つかりません: ${slug}`);
  return topic;
}

export function toSummary(topic: Topic): TopicSummary {
  const {
    slug,
    title,
    englishTitle,
    summary,
    section,
    category,
    kind,
    level,
    order,
    estimatedMinutes,
    status,
    tags,
  } = topic;
  return {
    slug,
    title,
    englishTitle,
    summary,
    section,
    category,
    kind,
    level,
    order,
    estimatedMinutes,
    status,
    tags,
  };
}

/** 同じカテゴリ内の前後の記事（order 順）。「前へ / 次へ」ナビに使う */
export function getAdjacentTopics(slug: string): {
  previous: TopicSummary | null;
  next: TopicSummary | null;
} {
  const topic = getTopicOrThrow(slug);
  const siblings = getPublishedTopics().filter((t) => t.category === topic.category);
  const index = siblings.findIndex((t) => t.slug === slug);
  return {
    previous: index > 0 ? toSummary(siblings[index - 1]) : null,
    next: index >= 0 && index < siblings.length - 1 ? toSummary(siblings[index + 1]) : null,
  };
}

export function getPrerequisites(slug: string): TopicSummary[] {
  const topic = getTopicOrThrow(slug);
  return topic.prerequisites
    .map((ref) => getTopic(ref))
    .filter((t): t is Topic => Boolean(t))
    .map(toSummary);
}

export function getRelated(slug: string): TopicSummary[] {
  const topic = getTopicOrThrow(slug);
  return topic.related
    .map((ref) => getTopic(ref))
    .filter((t): t is Topic => Boolean(t))
    .map(toSummary);
}

/** この記事を前提としている記事（= 次に読むとよい記事） */
export function getDependents(slug: string): TopicSummary[] {
  const edges = new Map(getPublishedTopics().map((t) => [t.slug, t.prerequisites]));
  const inverted = invertEdges(edges);
  return (inverted.get(slug) ?? [])
    .map((ref) => getTopic(ref))
    .filter((t): t is Topic => Boolean(t))
    .map(toSummary);
}

/** 推移的な前提知識（読むべき順） */
export function getPrerequisiteChain(slug: string): TopicSummary[] {
  const edges = new Map(getAllTopics().map((t) => [t.slug, t.prerequisites]));
  return collectPrerequisiteChain(slug, edges)
    .map((ref) => getTopic(ref))
    .filter((t): t is Topic => Boolean(t))
    .map(toSummary);
}

export function getTopicDiagramNodes(slug: string): DiagramNode[] {
  return getNodesBySlug(slug);
}

/** 左サイドナビの構造（カテゴリ → 区分 → 記事）。記事追加で自動的に増える */
export type NavigationGroup = {
  category: Category;
  categoryLabel: string;
  sections: { section: Section; topics: TopicSummary[] }[];
};

export function getNavigation(): NavigationGroup[] {
  const published = getPublishedTopics();
  const present = new Set(published.map((t) => t.category));
  const categories = CATEGORY_ORDER.filter((category) => present.has(category));
  return categories.map((category) => ({
    category,
    categoryLabel: CATEGORY_LABELS[category],
    sections: SECTION_ORDER.map((section) => ({
      section,
      topics: published
        .filter((t) => t.category === category && t.section === section)
        .map(toSummary),
    })).filter((group) => group.topics.length > 0),
  }));
}

export type SearchDocument = {
  slug: string;
  title: string;
  englishTitle: string;
  summary: string;
  aliases: string[];
  tags: string[];
  category: Category;
  section: Section;
  kind: string;
  nodeClass: string | null;
  level: number;
};

/** クライアント検索用のインデックス。タイトル・英語名・別名・タグを対象にする */
export function getSearchDocuments(): SearchDocument[] {
  return getPublishedTopics().map((topic) => ({
    slug: topic.slug,
    title: topic.title,
    englishTitle: topic.englishTitle,
    summary: topic.summary,
    aliases: topic.aliases,
    tags: topic.tags,
    category: topic.category,
    section: topic.section,
    kind: topic.kind,
    nodeClass: topic.nodeClass,
    level: topic.level,
  }));
}

/** 予定にあって、まだ記事ファイルが無いもの（準備中ページとカテゴリページの一覧に使う） */
export function getPendingTopics(): PlannedTopic[] {
  const { bySlug } = getTopicIndex();
  return PLANNED_TOPICS.filter((planned) => !bySlug.has(planned.slug));
}

export function getPendingTopic(slug: string): PlannedTopic | undefined {
  return getPendingTopics().find((planned) => planned.slug === slug);
}
