import type { Category, Section } from '@/lib/schema';

/**
 * 予定している記事と図の一覧（実装計画 docs/implementation-plan.md の 3 章と 4 章）。
 *
 * 図は記事より先にできるので、図のブロックが「まだ書いていない記事」を指すことがある。
 * ここに載っている slug は、記事ファイルが無くても図からリンクしてよい。
 * その場合 /topics/{slug} には「準備中」のページが出る（行き止まりにしない）。
 *
 * 記事ファイル（content/topics/{slug}.mdx）を書いたら、そちらが優先される。
 * この一覧から消す必要はない（予定と実績の突き合わせに使う）。
 */

export type PlannedTopic = {
  slug: string;
  title: string;
  category: Category;
  section: Section;
};

export const PLANNED_TOPICS: PlannedTopic[] = [
  // 仕組み
  { slug: 'node-and-link', title: 'ノードとリンク', category: 'engine', section: 'graph' },
  { slug: 'data-types', title: 'データ型とソケット', category: 'engine', section: 'graph' },
  { slug: 'widgets-and-inputs', title: 'ウィジェットと入力', category: 'engine', section: 'graph' },
  { slug: 'queue-and-execution', title: 'キューと実行順序', category: 'engine', section: 'execution' },
  { slug: 'execution-cache', title: '実行キャッシュ', category: 'engine', section: 'execution' },
  { slug: 'output-nodes', title: '出力ノード', category: 'engine', section: 'execution' },
  { slug: 'workflow-files', title: 'ワークフローの保存形式', category: 'engine', section: 'files' },
  { slug: 'model-folders', title: 'モデルファイルの置き場所', category: 'engine', section: 'files' },
  { slug: 'custom-nodes', title: 'カスタムノードと ComfyUI-Manager', category: 'engine', section: 'files' },
  { slug: 'organizing-graphs', title: 'グループ・Reroute・サブグラフ', category: 'engine', section: 'graph' },
  // 基本ワークフロー
  { slug: 'load-checkpoint', title: 'Load Checkpoint', category: 'basics', section: 'loader' },
  { slug: 'clip-text-encode', title: 'CLIP Text Encode', category: 'basics', section: 'conditioning' },
  { slug: 'positive-negative', title: 'ポジティブとネガティブ', category: 'basics', section: 'conditioning' },
  { slug: 'empty-latent-image', title: 'Empty Latent Image', category: 'basics', section: 'latent' },
  { slug: 'ksampler', title: 'KSampler', category: 'basics', section: 'sampler' },
  { slug: 'vae-decode', title: 'VAE Decode', category: 'basics', section: 'output' },
  { slug: 'save-and-preview', title: 'Save Image と Preview Image', category: 'basics', section: 'output' },
  // サンプリング
  { slug: 'latent-space', title: '潜在空間と VAE', category: 'sampling', section: 'noise' },
  { slug: 'noise-and-seed', title: 'ノイズとシード', category: 'sampling', section: 'noise' },
  { slug: 'steps', title: 'ステップ数', category: 'sampling', section: 'schedule' },
  { slug: 'cfg', title: 'CFG', category: 'sampling', section: 'guidance' },
  { slug: 'samplers-and-schedulers', title: 'サンプラーとスケジューラー', category: 'sampling', section: 'schedule' },
  { slug: 'denoise', title: 'denoise', category: 'sampling', section: 'schedule' },
  { slug: 'custom-sampling', title: 'SamplerCustomAdvanced', category: 'sampling', section: 'schedule' },
  // 応用
  { slug: 'lora', title: 'LoRA', category: 'recipes', section: 'change-model' },
  { slug: 'controlnet', title: 'ControlNet', category: 'recipes', section: 'change-conditioning' },
  { slug: 'conditioning-ops', title: 'Conditioning の結合・領域指定', category: 'recipes', section: 'change-conditioning' },
  { slug: 'img2img', title: 'img2img', category: 'recipes', section: 'change-latent' },
  { slug: 'inpainting', title: 'インペイント', category: 'recipes', section: 'change-latent' },
  { slug: 'hires-fix', title: 'Hires fix', category: 'recipes', section: 'change-latent' },
  { slug: 'upscale-model', title: 'アップスケールモデル', category: 'recipes', section: 'post-process' },
  { slug: 'model-families', title: 'モデル系統ごとの違い', category: 'recipes', section: 'model-family' },
  // 外部サイト
  { slug: 'use-existing-workflows', title: '既存のワークフローを使う', category: 'external', section: 'workflow-sources' },
  { slug: 'download-from-civitai', title: 'Civitai からモデルと LoRA を入れる', category: 'external', section: 'model-sites' },
  { slug: 'download-from-huggingface', title: 'Hugging Face からモデルを入れる', category: 'external', section: 'model-sites' },
];

export const PLANNED_TOPIC_MAP: ReadonlyMap<string, PlannedTopic> = new Map(
  PLANNED_TOPICS.map((topic) => [topic.slug, topic]),
);

/** 予定している図（まだ SVG が無いもの）。図からこれらへのリンクも許す */
export const PLANNED_DIAGRAMS: { id: string; title: string; page: string }[] = [
];
