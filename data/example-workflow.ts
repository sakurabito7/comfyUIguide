/**
 * 全ページで使い回す「共通作例」。
 *
 * 参照元サイトの共通例文に相当する。記事ごとに別の設定を書くと比較できなくなるため、
 * ウィジェットの値・プロンプトはここだけで管理し、記事からは <ExampleSettings /> や
 * MDX の scope（EXAMPLE）経由で参照する。
 *
 * 値は SDXL の基本モデルで txt2img をするときの、ごく一般的な設定。
 * sampler と scheduler は ComfyUI の既定ワークフローと同じ euler / normal にしている。
 */

export const EXAMPLE = {
  checkpoint: 'sd_xl_base_1.0.safetensors',
  positive: 'a red fox sitting in a snowy forest, morning light, detailed fur',
  negative: 'blurry, low quality, watermark',
  width: 1024,
  height: 1024,
  batchSize: 1,
  seed: 42,
  steps: 25,
  cfg: 7.0,
  samplerName: 'euler',
  scheduler: 'normal',
  denoise: 1.0,
  filenamePrefix: 'ComfyUI',
} as const;

/** 作例の潜在画像の形（SDXL は 4 チャンネル、縦横 1/8） */
export const EXAMPLE_LATENT_SHAPE = `[${EXAMPLE.batchSize}, 4, ${EXAMPLE.height / 8}, ${EXAMPLE.width / 8}]`;

/** 作例の出力画像の形（ComfyUI の IMAGE は [B, H, W, C]） */
export const EXAMPLE_IMAGE_SHAPE = `[${EXAMPLE.batchSize}, ${EXAMPLE.height}, ${EXAMPLE.width}, 3]`;

/** 作例を表で見せるための並び（ウィジェット名 → 値・意味） */
export const EXAMPLE_ROWS: { node: string; widget: string; value: string; note: string }[] = [
  { node: 'Load Checkpoint', widget: 'ckpt_name', value: EXAMPLE.checkpoint, note: 'SDXL の基本モデル' },
  { node: 'CLIP Text Encode（ポジティブ）', widget: 'text', value: EXAMPLE.positive, note: '描きたいもの' },
  { node: 'CLIP Text Encode（ネガティブ）', widget: 'text', value: EXAMPLE.negative, note: '避けたいもの' },
  { node: 'Empty Latent Image', widget: 'width × height', value: `${EXAMPLE.width} × ${EXAMPLE.height}`, note: 'SDXL が学習した解像度' },
  { node: 'Empty Latent Image', widget: 'batch_size', value: String(EXAMPLE.batchSize), note: '一度に作る枚数' },
  { node: 'KSampler', widget: 'seed', value: String(EXAMPLE.seed), note: '同じ値なら同じ絵になる' },
  { node: 'KSampler', widget: 'steps', value: String(EXAMPLE.steps), note: 'ノイズを減らす回数' },
  { node: 'KSampler', widget: 'cfg', value: EXAMPLE.cfg.toFixed(1), note: 'プロンプトへの寄せ方' },
  { node: 'KSampler', widget: 'sampler_name', value: EXAMPLE.samplerName, note: '1歩の進め方' },
  { node: 'KSampler', widget: 'scheduler', value: EXAMPLE.scheduler, note: 'ノイズの減らし方の配分' },
  { node: 'KSampler', widget: 'denoise', value: EXAMPLE.denoise.toFixed(2), note: '1.0 は白紙から描く' },
];
