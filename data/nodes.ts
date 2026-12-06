/**
 * 接続練習（/practice）で使うノードの定義。
 *
 * 入力・出力の名前と型は、記事の Front Matter（inputs / outputs）と同じものを使う。
 * 両者がずれていないことは tests/practice.test.ts で検査する。
 *
 * ここに載せるのは、基本ワークフローと 4 つの課題で使うノードだけ。
 * ウィジェットは課題に必要なものだけを持たせ、値は共通作例（data/example-workflow.ts）に合わせる。
 */

import { EXAMPLE } from '@/data/example-workflow';

export type NodeInputDef = {
  name: string;
  type: string;
  optional?: boolean;
};

export type NodeOutputDef = {
  /** 画面に出る出力名（ComfyUI では多くの場合、型名そのもの） */
  name: string;
  type: string;
};

export type WidgetDef = {
  name: string;
  kind: 'number' | 'text' | 'select';
  default: string | number;
  min?: number;
  max?: number;
  step?: number;
  options?: string[];
};

export type NodeDef = {
  /** API 形式の class_type */
  classType: string;
  /** 画面の表示名 */
  title: string;
  /** 一言説明（ノード追加の一覧に出る） */
  description: string;
  /** 解説記事の slug */
  slug: string | null;
  /** 追加メニューでのまとまり */
  group: 'loader' | 'conditioning' | 'latent' | 'sampling' | 'image' | 'output';
  inputs: NodeInputDef[];
  outputs: NodeOutputDef[];
  widgets: WidgetDef[];
  /** 出力ノード（OUTPUT_NODE = True）か */
  isOutput?: boolean;
};

export const NODE_GROUP_LABELS: Record<NodeDef['group'], string> = {
  loader: '読み込み',
  conditioning: '条件付け',
  latent: '潜在画像',
  sampling: 'サンプリング',
  image: '画像',
  output: '出力',
};

export const NODE_DEFS: NodeDef[] = [
  {
    classType: 'CheckpointLoaderSimple',
    title: 'Load Checkpoint',
    description: 'モデルファイルを MODEL・CLIP・VAE に分けて読む',
    slug: 'load-checkpoint',
    group: 'loader',
    inputs: [],
    outputs: [
      { name: 'MODEL', type: 'MODEL' },
      { name: 'CLIP', type: 'CLIP' },
      { name: 'VAE', type: 'VAE' },
    ],
    widgets: [{ name: 'ckpt_name', kind: 'text', default: EXAMPLE.checkpoint }],
  },
  {
    classType: 'LoraLoader',
    title: 'Load LoRA (Model and CLIP)',
    description: 'MODEL と CLIP に LoRA を重ねる',
    slug: 'lora',
    group: 'loader',
    inputs: [
      { name: 'model', type: 'MODEL' },
      { name: 'clip', type: 'CLIP' },
    ],
    outputs: [
      { name: 'MODEL', type: 'MODEL' },
      { name: 'CLIP', type: 'CLIP' },
    ],
    widgets: [
      { name: 'lora_name', kind: 'text', default: 'example_lora.safetensors' },
      { name: 'strength_model', kind: 'number', default: 1.0, min: -100, max: 100, step: 0.01 },
      { name: 'strength_clip', kind: 'number', default: 1.0, min: -100, max: 100, step: 0.01 },
    ],
  },
  {
    classType: 'ControlNetLoader',
    title: 'Load ControlNet Model',
    description: 'ControlNet のモデルを読む',
    slug: null,
    group: 'loader',
    inputs: [],
    outputs: [{ name: 'CONTROL_NET', type: 'CONTROL_NET' }],
    widgets: [{ name: 'control_net_name', kind: 'text', default: 'example_controlnet.safetensors' }],
  },
  {
    classType: 'UpscaleModelLoader',
    title: 'Load Upscale Model',
    description: 'アップスケールモデルを読む',
    slug: null,
    group: 'loader',
    inputs: [],
    outputs: [{ name: 'UPSCALE_MODEL', type: 'UPSCALE_MODEL' }],
    widgets: [{ name: 'model_name', kind: 'text', default: '4x_example_upscaler.safetensors' }],
  },
  {
    classType: 'CLIPTextEncode',
    title: 'CLIP Text Encode',
    description: 'プロンプトを CONDITIONING にする',
    slug: 'clip-text-encode',
    group: 'conditioning',
    inputs: [{ name: 'clip', type: 'CLIP' }],
    outputs: [{ name: 'CONDITIONING', type: 'CONDITIONING' }],
    widgets: [{ name: 'text', kind: 'text', default: '' }],
  },
  {
    classType: 'ControlNetApplyAdvanced',
    title: 'Apply ControlNet',
    description: '条件に ControlNet の画像を足す',
    slug: 'controlnet',
    group: 'conditioning',
    inputs: [
      { name: 'positive', type: 'CONDITIONING' },
      { name: 'negative', type: 'CONDITIONING' },
      { name: 'control_net', type: 'CONTROL_NET' },
      { name: 'image', type: 'IMAGE' },
      { name: 'vae', type: 'VAE', optional: true },
    ],
    outputs: [
      { name: 'positive', type: 'CONDITIONING' },
      { name: 'negative', type: 'CONDITIONING' },
    ],
    widgets: [
      { name: 'strength', kind: 'number', default: 1.0, min: 0, max: 10, step: 0.01 },
      { name: 'start_percent', kind: 'number', default: 0.0, min: 0, max: 1, step: 0.001 },
      { name: 'end_percent', kind: 'number', default: 1.0, min: 0, max: 1, step: 0.001 },
    ],
  },
  {
    classType: 'EmptyLatentImage',
    title: 'Empty Latent Image',
    description: '白紙の潜在画像を作る',
    slug: 'empty-latent-image',
    group: 'latent',
    inputs: [],
    outputs: [{ name: 'LATENT', type: 'LATENT' }],
    widgets: [
      { name: 'width', kind: 'number', default: EXAMPLE.width, min: 16, max: 16384, step: 8 },
      { name: 'height', kind: 'number', default: EXAMPLE.height, min: 16, max: 16384, step: 8 },
      { name: 'batch_size', kind: 'number', default: EXAMPLE.batchSize, min: 1, max: 4096, step: 1 },
    ],
  },
  {
    classType: 'VAEEncode',
    title: 'VAE Encode',
    description: '画像を潜在画像に縮める',
    slug: 'img2img',
    group: 'latent',
    inputs: [
      { name: 'pixels', type: 'IMAGE' },
      { name: 'vae', type: 'VAE' },
    ],
    outputs: [{ name: 'LATENT', type: 'LATENT' }],
    widgets: [],
  },
  {
    classType: 'LatentUpscaleBy',
    title: 'Upscale Latent By',
    description: '潜在画像を倍率で拡大する',
    slug: 'hires-fix',
    group: 'latent',
    inputs: [{ name: 'samples', type: 'LATENT' }],
    outputs: [{ name: 'LATENT', type: 'LATENT' }],
    widgets: [
      {
        name: 'upscale_method',
        kind: 'select',
        default: 'nearest-exact',
        options: ['nearest-exact', 'bilinear', 'area', 'bicubic', 'bislerp'],
      },
      { name: 'scale_by', kind: 'number', default: 1.5, min: 0.01, max: 8, step: 0.01 },
    ],
  },
  {
    classType: 'KSampler',
    title: 'KSampler',
    description: 'ノイズを取り除いて潜在画像を描く',
    slug: 'ksampler',
    group: 'sampling',
    inputs: [
      { name: 'model', type: 'MODEL' },
      { name: 'positive', type: 'CONDITIONING' },
      { name: 'negative', type: 'CONDITIONING' },
      { name: 'latent_image', type: 'LATENT' },
    ],
    outputs: [{ name: 'LATENT', type: 'LATENT' }],
    widgets: [
      { name: 'seed', kind: 'number', default: EXAMPLE.seed, min: 0, step: 1 },
      { name: 'steps', kind: 'number', default: EXAMPLE.steps, min: 1, max: 10000, step: 1 },
      { name: 'cfg', kind: 'number', default: EXAMPLE.cfg, min: 0, max: 100, step: 0.1 },
      {
        name: 'sampler_name',
        kind: 'select',
        default: EXAMPLE.samplerName,
        options: ['euler', 'euler_ancestral', 'dpmpp_2m', 'dpmpp_2m_sde', 'uni_pc'],
      },
      {
        name: 'scheduler',
        kind: 'select',
        default: EXAMPLE.scheduler,
        options: ['normal', 'karras', 'exponential', 'sgm_uniform', 'simple', 'beta'],
      },
      { name: 'denoise', kind: 'number', default: EXAMPLE.denoise, min: 0, max: 1, step: 0.01 },
    ],
  },
  {
    classType: 'VAEDecode',
    title: 'VAE Decode',
    description: '潜在画像を画像に戻す',
    slug: 'vae-decode',
    group: 'image',
    inputs: [
      { name: 'samples', type: 'LATENT' },
      { name: 'vae', type: 'VAE' },
    ],
    outputs: [{ name: 'IMAGE', type: 'IMAGE' }],
    widgets: [],
  },
  {
    classType: 'LoadImage',
    title: 'Load Image',
    description: '画像ファイルを読む（マスクも出る）',
    slug: null,
    group: 'image',
    inputs: [],
    outputs: [
      { name: 'IMAGE', type: 'IMAGE' },
      { name: 'MASK', type: 'MASK' },
    ],
    widgets: [{ name: 'image', kind: 'text', default: 'example.png' }],
  },
  {
    classType: 'ImageUpscaleWithModel',
    title: 'Upscale Image (using Model)',
    description: 'アップスケールモデルで画像を拡大する',
    slug: 'upscale-model',
    group: 'image',
    inputs: [
      { name: 'upscale_model', type: 'UPSCALE_MODEL' },
      { name: 'image', type: 'IMAGE' },
    ],
    outputs: [{ name: 'IMAGE', type: 'IMAGE' }],
    widgets: [],
  },
  {
    classType: 'SaveImage',
    title: 'Save Image',
    description: '画像を output フォルダに保存する',
    slug: 'save-and-preview',
    group: 'output',
    inputs: [{ name: 'images', type: 'IMAGE' }],
    outputs: [],
    widgets: [{ name: 'filename_prefix', kind: 'text', default: EXAMPLE.filenamePrefix }],
    isOutput: true,
  },
  {
    classType: 'PreviewImage',
    title: 'Preview Image',
    description: '画像を画面に表示するだけ',
    slug: 'save-and-preview',
    group: 'output',
    inputs: [{ name: 'images', type: 'IMAGE' }],
    outputs: [],
    widgets: [],
    isOutput: true,
  },
];

export const NODE_DEF_MAP: ReadonlyMap<string, NodeDef> = new Map(
  NODE_DEFS.map((def) => [def.classType, def]),
);

export function getNodeDef(classType: string): NodeDef {
  const def = NODE_DEF_MAP.get(classType);
  if (!def) throw new Error(`未定義のノード: ${classType}`);
  return def;
}
