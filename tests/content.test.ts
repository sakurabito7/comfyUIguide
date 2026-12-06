import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

import {
  CONTENT_DIR,
  getAdjacentTopics,
  getAllTopics,
  getDependents,
  getNavigation,
  getPrerequisiteChain,
  getPrerequisites,
  getPublishedTopics,
  getRelated,
  getSearchDocuments,
  getTopic,
  getTopicIndex,
} from '@/lib/content';
import { frontMatterSchema } from '@/lib/schema';
import {
  allReferencedSlugs,
  findNodeById,
  getDiagramIds,
  getDiagramNodes,
} from '@/lib/diagram';
import { DIAGRAMS, getDiagramMeta } from '@/data/diagrams';
import { PLANNED_DIAGRAMS, PLANNED_TOPICS, PLANNED_TOPIC_MAP } from '@/data/planned';
import { CATEGORY_INFO } from '@/data/categories';
import { CATEGORIES, SECTION_CATEGORY } from '@/lib/schema';
import { detectCycles } from '@/lib/graph';
import { EXAMPLE } from '@/data/example-workflow';
import { SOCKET_TYPES, getSocketType, parseSocket } from '@/data/socket-types';

/**
 * ビルドを守るためのコンテンツ検査。
 * `npm run validate`（prebuild で自動実行）はこのファイルだけを走らせる。
 */

const svgPathOf = (diagramId: string) =>
  path.join(process.cwd(), 'public', 'assets', `${diagramId}-flow-ja.svg`);

describe('記事メタデータ', () => {
  it('すべての記事が Front Matter スキーマを満たし、例外なく読み込める', () => {
    const index = getTopicIndex();
    expect(index.topics.length).toBeGreaterThan(0);
    // 読み込めた時点で zod 検証・参照切れ・循環検査はすべて通過している
    expect(index.published.length).toBe(index.topics.length);
  });

  it('必須項目が欠けている Front Matter は検証に失敗する', () => {
    const valid = {
      title: 'テスト',
      englishTitle: 'Test',
      slug: 'test-topic',
      category: 'engine',
      section: 'graph',
      kind: 'concept',
      level: 1,
      order: 1,
      estimatedMinutes: 5,
      summary: '10文字以上の要約テキストです。',
      status: 'published',
      lastReviewed: '2026-12-06',
    };
    expect(frontMatterSchema.safeParse(valid).success).toBe(true);

    for (const field of ['title', 'englishTitle', 'slug', 'category', 'section', 'kind', 'summary', 'lastReviewed']) {
      const broken: Record<string, unknown> = { ...valid };
      delete broken[field];
      expect(
        frontMatterSchema.safeParse(broken).success,
        `${field} が無くても通ってしまう`,
      ).toBe(false);
    }
  });

  it('lastReviewed の書式が不正なら失敗する', () => {
    const result = frontMatterSchema.safeParse({
      title: 'テスト',
      englishTitle: 'Test',
      slug: 'test-topic',
      category: 'engine',
      section: 'graph',
      kind: 'concept',
      level: 1,
      order: 1,
      estimatedMinutes: 5,
      summary: '10文字以上の要約テキストです。',
      status: 'published',
      lastReviewed: '2026/12/06',
    });
    expect(result.success).toBe(false);
  });

  it('ソケットの宣言は "名前: 型" か "型" の形でなければ失敗する', () => {
    const base = {
      title: 'テスト',
      englishTitle: 'Test',
      slug: 'test-topic',
      category: 'basics',
      section: 'sampler',
      kind: 'node',
      nodeClass: 'Test',
      level: 1,
      order: 1,
      estimatedMinutes: 5,
      summary: '10文字以上の要約テキストです。',
      status: 'published',
      lastReviewed: '2026-12-06',
    };
    expect(frontMatterSchema.safeParse({ ...base, inputs: ['model: MODEL'], outputs: ['LATENT'] }).success).toBe(true);
    for (const bad of ['model:MODEL', 'Model: MODEL', 'model: latent', 'MODEL LATENT']) {
      expect(frontMatterSchema.safeParse({ ...base, inputs: [bad] }).success, bad).toBe(false);
    }
  });

  it('ファイル名と slug が一致している', () => {
    for (const file of fs.readdirSync(CONTENT_DIR).filter((f) => f.endsWith('.mdx'))) {
      const { data } = matter(fs.readFileSync(path.join(CONTENT_DIR, file), 'utf8'));
      expect(`${data.slug}.mdx`).toBe(file);
    }
  });
});

describe('全体図とのリンク整合', () => {
  it('SVG のリンクは記事（/topics/{slug}）か別の図のページだけである', () => {
    const pages = new Set([...DIAGRAMS, ...PLANNED_DIAGRAMS].map((d) => d.page));
    for (const diagramId of getDiagramIds()) {
      const svg = fs.readFileSync(svgPathOf(diagramId), 'utf8');
      const hrefs = [...svg.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
      expect(hrefs.length, `${diagramId} にリンクがない`).toBeGreaterThan(0);
      for (const href of hrefs) {
        const ok = /^\/topics\/[a-z0-9-]+$/.test(href) || pages.has(href);
        expect(ok, `${diagramId}: 想定外のリンク ${href}`).toBe(true);
      }
    }
  });

  it('すべての図が data/diagrams.ts に登録されている', () => {
    for (const diagramId of getDiagramIds()) {
      expect(getDiagramMeta(diagramId), `${diagramId} が未登録`).toBeDefined();
    }
    for (const meta of DIAGRAMS) {
      expect(getDiagramIds(), `${meta.id} のSVGがない`).toContain(meta.id);
    }
  });

  it('SVG からリンクされている記事は、公開済みか予定（準備中ページあり）のどちらかである', () => {
    for (const slug of allReferencedSlugs()) {
      const topic = getTopic(slug);
      if (topic) {
        expect(topic.status, `${slug} が未公開`).toBe('published');
      } else {
        expect(PLANNED_TOPIC_MAP.has(slug), `${slug} は記事も予定もない`).toBe(true);
      }
    }
  });

  it('記事を書き終えたカテゴリの図は、準備中ページへのリンクを含まない', () => {
    // カテゴリの予定数だけ記事が公開されたら、その図のブロックはすべて本物の記事へ行く
    for (const meta of DIAGRAMS) {
      if (!meta.category) continue;
      const published = getPublishedTopics().filter((t) => t.category === meta.category).length;
      if (published < CATEGORY_INFO[meta.category].plannedCount) continue;
      for (const node of getDiagramNodes(meta.id)) {
        if (node.kind !== 'topic' || !node.slug) continue;
        expect(getTopic(node.slug), `${meta.id}: ${node.nodeId} → ${node.slug} が準備中`).toBeDefined();
      }
    }
  });

  it('記事の diagramNode が図のノードと対応している', () => {
    for (const topic of getAllTopics()) {
      if (!topic.diagramNode) continue;
      const node = findNodeById(topic.diagramNode);
      expect(node, `${topic.slug} の diagramNode が図にない`).toBeDefined();
      expect(node?.slug).toBe(topic.slug);
    }
  });

  it('図のノードは処理順（flowOrder）が 1 から連番になっている', () => {
    for (const diagramId of getDiagramIds()) {
      const nodes = getDiagramNodes(diagramId);
      const orders = nodes.map((n) => n.flowOrder);
      expect(orders, diagramId).toEqual(Array.from({ length: nodes.length }, (_, i) => i + 1));
    }
  });
});

describe('予定の一覧（data/planned.ts）', () => {
  it('予定の slug に重複がなく、区分とカテゴリが一致している', () => {
    const slugs = PLANNED_TOPICS.map((t) => t.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const planned of PLANNED_TOPICS) {
      expect(SECTION_CATEGORY[planned.section], planned.slug).toBe(planned.category);
    }
  });

  it('カテゴリごとの予定本数が紹介文の本数と一致する', () => {
    for (const category of CATEGORIES) {
      const count = PLANNED_TOPICS.filter((t) => t.category === category).length;
      expect(count, category).toBe(CATEGORY_INFO[category].plannedCount);
    }
  });

  it('書いた記事は予定どおりのカテゴリと区分に置かれている', () => {
    for (const topic of getAllTopics()) {
      const planned = PLANNED_TOPIC_MAP.get(topic.slug);
      if (!planned) continue; // 予定外の記事を足すのは自由
      expect(topic.category, topic.slug).toBe(planned.category);
      expect(topic.section, topic.slug).toBe(planned.section);
    }
  });

  it('予定の図は、まだ SVG が無いものだけを載せる', () => {
    for (const planned of PLANNED_DIAGRAMS) {
      expect(getDiagramIds(), `${planned.id} はもう描いたので PLANNED_DIAGRAMS から外す`).not.toContain(planned.id);
    }
  });
});

describe('ナビゲーションの自動生成', () => {
  it('前提知識・関連記事の参照先がすべて実在する', () => {
    for (const topic of getAllTopics()) {
      for (const slug of [...topic.prerequisites, ...topic.related]) {
        expect(getTopic(slug), `${topic.slug} → ${slug} が未解決`).toBeDefined();
      }
    }
  });

  it('前提知識に循環がない', () => {
    const edges = new Map(getAllTopics().map((t) => [t.slug, t.prerequisites]));
    expect(detectCycles(edges)).toEqual([]);
  });

  it('循環を作ると detectCycles が検出する', () => {
    const edges = new Map([
      ['a', ['b']],
      ['b', ['c']],
      ['c', ['a']],
    ]);
    const cycles = detectCycles(edges);
    expect(cycles.length).toBe(1);
    expect(cycles[0][0]).toBe(cycles[0][cycles[0].length - 1]);
  });

  it('前後ページがカテゴリ内の order 順に生成される', () => {
    // 前後ナビは同じカテゴリの中だけを行き来する（基本ワークフローの次に応用へは飛ばない）
    const categories = [...new Set(getPublishedTopics().map((t) => t.category))];
    expect(categories.length).toBeGreaterThan(0);

    for (const category of categories) {
      const siblings = getPublishedTopics().filter((t) => t.category === category);
      const first = siblings[0];
      const last = siblings[siblings.length - 1];

      expect(getAdjacentTopics(first.slug).previous, `${category} の先頭`).toBeNull();
      expect(getAdjacentTopics(last.slug).next, `${category} の末尾`).toBeNull();

      for (let i = 1; i < siblings.length - 1; i += 1) {
        const { previous, next } = getAdjacentTopics(siblings[i].slug);
        expect(previous?.slug, `${siblings[i].slug} の前`).toBe(siblings[i - 1].slug);
        expect(next?.slug, `${siblings[i].slug} の次`).toBe(siblings[i + 1].slug);
      }
    }
  });

  it('前提知識・関連記事・逆引き・推移的な前提知識が例外なく解決される', () => {
    for (const topic of getPublishedTopics()) {
      expect(getPrerequisites(topic.slug).map((t) => t.slug)).toEqual(topic.prerequisites);
      expect(getRelated(topic.slug).map((t) => t.slug)).toEqual(topic.related);
      for (const dependent of getDependents(topic.slug)) {
        expect(getTopic(dependent.slug)?.prerequisites).toContain(topic.slug);
      }
      const chain = getPrerequisiteChain(topic.slug).map((t) => t.slug);
      expect(chain).not.toContain(topic.slug);
    }
  });

  it('サイドナビが記事から自動生成される', () => {
    const nav = getNavigation();
    expect(nav.length).toBeGreaterThan(0);
    const total = nav.flatMap((g) => g.sections).flatMap((s) => s.topics).length;
    expect(total).toBe(getPublishedTopics().length);
  });

  it('検索インデックスに日本語名・英語名・内部名・別名が含まれる', () => {
    const docs = getSearchDocuments();
    expect(docs.length).toBe(getPublishedTopics().length);
    const doc = docs.find((d) => d.slug === 'node-and-link');
    expect(doc?.englishTitle).toBe('Nodes and Links');
    expect(doc?.aliases).toContain('ノード');
    for (const topic of getPublishedTopics()) {
      expect(docs.find((d) => d.slug === topic.slug)?.nodeClass).toBe(topic.nodeClass);
    }
  });
});

const stripCodeBlocks = (mdx: string) => mdx.replace(/```[\s\S]*?```/g, '');

describe('データ型の一貫性', () => {
  it('データ型の定義に重複がなく、色が決まっている', () => {
    const ids = SOCKET_TYPES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const type of SOCKET_TYPES) {
      expect(type.id).toMatch(/^[A-Z][A-Z0-9_]*$/);
      expect(type.stroke, type.id).toMatch(/^#[0-9a-f]{6}$/i);
      expect(type.fill, type.id).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it('Front Matter の入出力の型はすべて定義済みである', () => {
    for (const topic of getAllTopics()) {
      for (const socket of [...topic.inputs, ...topic.outputs]) {
        expect(getSocketType(parseSocket(socket).type), `${topic.slug}: ${socket}`).toBeDefined();
      }
    }
  });

  it('本文の <Socket type> と NodeInterface の type はすべて定義済みである', () => {
    for (const topic of getAllTopics()) {
      const body = stripCodeBlocks(topic.body);
      const used = [
        ...[...body.matchAll(/<Socket\s+type="([^"]+)"/g)].map((m) => m[1]),
        ...[...body.matchAll(/\btype:\s*['"]([^'"]+)['"]/g)].map((m) => m[1]),
      ];
      for (const type of used) {
        expect(getSocketType(type), `${topic.slug} で未定義の型 ${type}`).toBeDefined();
      }
    }
  });

  it('ノード記事は内部名を持ち、入出力が NodeInterface と同じ型で書かれている', () => {
    for (const topic of getAllTopics().filter((t) => t.kind === 'node')) {
      expect(topic.nodeClass, `${topic.slug} に nodeClass がない`).toBeTruthy();
      const body = stripCodeBlocks(topic.body);
      const declared = new Set([...topic.inputs, ...topic.outputs].map((s) => parseSocket(s).type));
      const tableTypes = new Set([...body.matchAll(/\btype:\s*['"]([^'"]+)['"]/g)].map((m) => m[1]));
      expect([...tableTypes].sort(), `${topic.slug}: 表と Front Matter の型が一致しない`).toEqual(
        [...declared].sort(),
      );
    }
  });
});

describe('記述の一貫性', () => {
  it('すべての記事に3段階の深掘り表示がある', () => {
    for (const topic of getAllTopics()) {
      for (const level of [1, 2, 3]) {
        expect(
          topic.body.includes(`<Level n={${level}}>`),
          `${topic.slug} に Level ${level} がない`,
        ).toBe(true);
      }
    }
  });

  it('すべての記事に「よくある誤解」がある', () => {
    for (const topic of getAllTopics()) {
      expect(topic.body.includes('<Misconception'), `${topic.slug} に「よくある誤解」がない`).toBe(true);
    }
  });

  it('ノード記事には入出力表・共通作例・API 形式がある', () => {
    for (const topic of getAllTopics().filter((t) => t.kind === 'node')) {
      expect(topic.body.includes('<NodeInterface'), `${topic.slug} に入出力表がない`).toBe(true);
      expect(topic.body.includes('<ExampleSettings'), `${topic.slug} に共通作例がない`).toBe(true);
      expect(topic.body.includes('<ApiJson'), `${topic.slug} に API 形式がない`).toBe(true);
    }
  });

  it('Level 3 には API 形式かカスタムノード定義のどちらかがある', () => {
    for (const topic of getAllTopics()) {
      const level3 = topic.body.slice(topic.body.indexOf('<Level n={3}>'));
      expect(
        level3.includes('<ApiJson') || level3.includes('<CustomNodeDef'),
        `${topic.slug} の Level 3 にコードの枠がない`,
      ).toBe(true);
    }
  });

  it('共通作例のプロンプトを散文に直書きしていない（コード例は除く）', () => {
    // 作例を変えたときに書き換え漏れが出ないよう、散文では <ExampleSettings /> か {EXAMPLE.positive} を使う
    for (const topic of getAllTopics()) {
      const prose = stripCodeBlocks(topic.body);
      expect(prose.includes(EXAMPLE.positive), `${topic.slug} が散文にプロンプトを直書きしている`).toBe(false);
      expect(prose.includes(EXAMPLE.negative), `${topic.slug} が散文にプロンプトを直書きしている`).toBe(false);
    }
  });
});

describe('記事の状態管理', () => {
  it('lastReviewed が古い記事は警告として報告される（ビルドは止めない）', () => {
    const { warnings } = getTopicIndex();
    // 現時点では警告ゼロを期待するが、将来古くなったら警告が出る
    for (const warning of warnings) {
      // eslint-disable-next-line no-console
      console.warn(`[content] ${warning}`);
    }
    expect(Array.isArray(warnings)).toBe(true);
  });
});
