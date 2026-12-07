import { z } from 'zod';

/**
 * 記事（content/topics/*.mdx）の Front Matter スキーマ。
 *
 * ここが「記事メタデータの唯一の定義」であり、ナビゲーション・関連記事・
 * 前提知識・検索インデックス・サイトマップはすべてこの値から自動生成される。
 * 必須項目が欠けている場合はビルド時に例外を投げる（= ビルドを失敗させる）。
 */

/**
 * カテゴリ。engine・basics・sampling・recipes はサイトの階層1・2の図と1対1に対応する。
 * external（外部サイト）だけは図を持たず、記事の一覧だけのカテゴリ。
 */
export const CATEGORIES = ['engine', 'basics', 'sampling', 'recipes', 'external'] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  engine: '仕組み',
  basics: '基本ワークフロー',
  sampling: 'サンプリング',
  recipes: '応用',
  external: '外部サイト',
};

/** カテゴリの図を載せるページ。パンくず・前後ナビの「全体図へ」の行き先 */
export const CATEGORY_PAGES: Record<Category, string> = {
  engine: '/engine',
  basics: '/basics',
  sampling: '/sampling',
  recipes: '/recipes',
  external: '/external',
};

/** 左ナビ・記事一覧でのカテゴリの並び（学ぶ順） */
export const CATEGORY_ORDER: Category[] = ['basics', 'engine', 'sampling', 'recipes', 'external'];

/**
 * 図における配置区分。SVG の data-section と同じ語彙を使う。
 * カテゴリごとに使う値が異なる。左ナビはカテゴリと区分の両方でまとめるため、
 * 無関係な組み合わせは空になって自動的に消える。
 */
export const SECTIONS = [
  // 図から別の図へ降りる入口（全体の地図の帯など）
  'overview',
  // 仕組み
  'graph',
  'execution',
  'files',
  // 基本ワークフロー
  'loader',
  'conditioning',
  'latent',
  'sampler',
  'output',
  // サンプリング
  'noise',
  'guidance',
  'schedule',
  // 応用
  'change-model',
  'change-conditioning',
  'change-latent',
  'post-process',
  'model-family',
  // 外部サイト
  'workflow-sources',
  'model-sites',
] as const;
export type Section = (typeof SECTIONS)[number];

export const SECTION_LABELS: Record<Section, string> = {
  overview: '別の図へ',
  graph: 'グラフの作り',
  execution: '実行のしくみ',
  files: 'ファイルと拡張',
  loader: 'モデルの読み込み',
  conditioning: '条件付け',
  latent: '潜在画像',
  sampler: 'サンプリング',
  output: '出力',
  noise: 'ノイズ',
  guidance: 'ガイダンス',
  schedule: '進め方',
  'change-model': 'MODEL を変える',
  'change-conditioning': 'CONDITIONING を変える',
  'change-latent': 'LATENT を変える',
  'post-process': '後処理',
  'model-family': 'モデル系統',
  'workflow-sources': 'ワークフローを手に入れる',
  'model-sites': 'モデルを手に入れる',
};

/** 区分 → 所属カテゴリ。区分の色（バッジ・小地図）はカテゴリの色を使う */
export const SECTION_CATEGORY: Record<Section, Category> = {
  overview: 'basics',
  graph: 'engine',
  execution: 'engine',
  files: 'engine',
  loader: 'basics',
  conditioning: 'basics',
  latent: 'basics',
  sampler: 'basics',
  output: 'basics',
  noise: 'sampling',
  guidance: 'sampling',
  schedule: 'sampling',
  'change-model': 'recipes',
  'change-conditioning': 'recipes',
  'change-latent': 'recipes',
  'post-process': 'recipes',
  'model-family': 'recipes',
  'workflow-sources': 'external',
  'model-sites': 'external',
};

/** 左ナビとノード一覧での区分の並び順 */
export const SECTION_ORDER: Section[] = [...SECTIONS];

/** 記事の種類（絞り込みの軸）。ノード1つの解説か、概念か、ノードの組み合わせか */
export const KINDS = ['concept', 'node', 'workflow'] as const;
export type Kind = (typeof KINDS)[number];

export const KIND_LABELS: Record<Kind, string> = {
  concept: '概念',
  node: 'ノード',
  workflow: 'ワークフロー',
};

/** 公開状態。draft / review はナビゲーションと検索から除外される。 */
export const STATUSES = ['draft', 'review', 'published'] as const;
export type Status = (typeof STATUSES)[number];

/**
 * 難易度。深掘り表示の Level 1/2/3（概要・使い方・中身）とは別の軸なので注意。
 * 1=入門 / 2=標準 / 3=発展
 */
export const DIFFICULTY_LABELS: Record<1 | 2 | 3, string> = {
  1: '入門',
  2: '標準',
  3: '発展',
};

/** 応用テクニックが KSampler へのどの入力を変えるか（応用の地図の列） */
export const CHANGES = ['MODEL', 'CONDITIONING', 'LATENT', 'IMAGE', 'ALL'] as const;
export type Change = (typeof CHANGES)[number];

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

const slugField = z
  .string()
  .regex(slugPattern, 'slug は小文字英数字とハイフンのみ使用できます');

/**
 * ソケットの宣言。"名前: 型" または "型" の形で書く。
 * 型の綴りは data/socket-types.ts と照合する（lib/content.ts の検証）。
 */
const socketField = z
  .string()
  .regex(
    /^(?:[a-z_][a-z0-9_]*: )?[A-Z][A-Z0-9_]*$/,
    'は "名前: 型" か "型" の形で書いてください（例: "model: MODEL"）',
  );

export const frontMatterSchema = z.object({
  /** 日本語名（H1・ナビ・パンくずで使う） */
  title: z.string().min(1),
  /** 英語名。ノード記事は ComfyUI の画面に出る表示名 */
  englishTitle: z.string().min(1),
  slug: slugField,
  category: z.enum(CATEGORIES),
  section: z.enum(SECTIONS),
  kind: z.enum(KINDS),
  /** 難易度 1..3 */
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  /** 学習順（カテゴリ内での並び順。前後ナビの根拠になる） */
  order: z.number().int().positive(),
  estimatedMinutes: z.number().int().positive().max(180),
  /** 30秒で分かる要約（ページヘッダーと検索結果に出る） */
  summary: z.string().min(10),
  prerequisites: z.array(slugField).default([]),
  related: z.array(slugField).default([]),
  /** 図のどのノードに対応するか（generated/diagram-nodes.json の nodeId） */
  diagramNode: z.string().min(1).nullable().default(null),
  /** ComfyUI 内部のノード名（API 形式の class_type）。概念記事は null */
  nodeClass: z.string().min(1).nullable().default(null),
  /** 入力ソケット */
  inputs: z.array(socketField).default([]),
  /** 出力ソケット */
  outputs: z.array(socketField).default([]),
  /** ウィジェット（ノード上で直接値を入れる欄）の名前 */
  widgets: z.array(z.string().regex(/^[a-z_][a-z0-9_]*$/)).default([]),
  /** 応用記事のみ。KSampler へのどの入力を変えるテクニックか */
  changes: z.enum(CHANGES).nullable().default(null),
  /** 検索用の別名（日本語・英語・略称） */
  aliases: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
  status: z.enum(STATUSES),
  /**
   * YAML は 2026-12-06 のような無引用の日付を Date として読むため、
   * 文字列へそろえてから検証する（"2026-12-06" と書いた場合も同じ結果になる）。
   */
  lastReviewed: z.preprocess(
    (value) =>
      value instanceof Date ? value.toISOString().slice(0, 10) : value,
    z.string().regex(datePattern, 'は YYYY-MM-DD 形式で記述してください'),
  ),
  /** 将来の多言語化に備えた予約フィールド */
  lang: z.string().default('ja'),
});

export type FrontMatter = z.infer<typeof frontMatterSchema>;
