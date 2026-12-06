/**
 * ComfyUI のデータ型（ソケットの型）の定義。サイト全体の唯一の情報源。
 *
 * - 記事の Front Matter（inputs / outputs）に書ける型はここにあるものだけ
 * - 型チップ・データ型一覧ページ・図の線の色・接続練習の判定はすべてここを参照する
 *
 * 色について:
 *   stroke / fill はこのサイトで使う色（白地で読める濃さに調整したもの）。
 *   uiColor は ComfyUI 本体の既定パレットでのリンクの色の目安。テーマや版で変わるため、
 *   確かめられていない型は null にしている。
 */

export type SocketGroup = 'model' | 'data' | 'sampling' | 'primitive';

export type SocketType = {
  /** 型名（ComfyUI 内部の綴り。大文字） */
  id: string;
  /** 日本語の呼び名 */
  label: string;
  group: SocketGroup;
  /** 何を運ぶか（1文） */
  meaning: string;
  /** Python 側での実体（Level 3 の説明用） */
  runtime: string;
  /** 主に作るノード */
  producedBy: string[];
  /** 主に受け取るノード */
  consumedBy: string[];
  /** サイトで使う線・文字の色 */
  stroke: string;
  /** サイトで使う塗りの色 */
  fill: string;
  /** ComfyUI 本体の既定パレットでのリンク色（目安） */
  uiColor: string | null;
};

export const SOCKET_GROUP_LABELS: Record<SocketGroup, string> = {
  model: 'モデル（読み込んだ部品）',
  data: '流れるデータ',
  sampling: 'サンプリングの部品',
  primitive: '基本の値（ウィジェット）',
};

export const SOCKET_TYPES: SocketType[] = [
  {
    id: 'MODEL',
    label: '拡散モデル',
    group: 'model',
    meaning: 'ノイズを少しずつ取り除く本体（UNet や DiT）。LoRA などで中身を書き換えられる。',
    runtime: 'ModelPatcher（重みとパッチの一覧を持つラッパー）',
    producedBy: ['Load Checkpoint', 'Load Diffusion Model', 'LoraLoader'],
    consumedBy: ['KSampler', 'LoraLoader', 'ModelSampling 系'],
    stroke: '#6941c6',
    fill: '#efe9fd',
    uiColor: '#B39DDB',
  },
  {
    id: 'CLIP',
    label: 'テキストエンコーダー',
    group: 'model',
    meaning: 'プロンプトの文字を、モデルが読める数値（CONDITIONING）に変える部品。',
    runtime: 'CLIP（トークナイザーとテキストエンコーダーの組）',
    producedBy: ['Load Checkpoint', 'Load CLIP', 'DualCLIPLoader', 'LoraLoader'],
    consumedBy: ['CLIP Text Encode', 'LoraLoader'],
    stroke: '#8a6d00',
    fill: '#fff6cc',
    uiColor: '#FFD500',
  },
  {
    id: 'VAE',
    label: 'VAE',
    group: 'model',
    meaning: '画像と潜在画像（LATENT）を行き来させる変換器。',
    runtime: 'VAE（エンコーダーとデコーダーの組）',
    producedBy: ['Load Checkpoint', 'Load VAE'],
    consumedBy: ['VAE Decode', 'VAE Encode', 'VAE Encode (for Inpainting)'],
    stroke: '#b42318',
    fill: '#fdecea',
    uiColor: '#FF6E6E',
  },
  {
    id: 'CONTROL_NET',
    label: 'ControlNet',
    group: 'model',
    meaning: '線画・深度・ポーズなどの画像で構図を縛るための追加モデル。',
    runtime: 'ControlNet（追加の重み）',
    producedBy: ['Load ControlNet Model'],
    consumedBy: ['Apply ControlNet'],
    stroke: '#0e7490',
    fill: '#dff6fa',
    uiColor: null,
  },
  {
    id: 'UPSCALE_MODEL',
    label: 'アップスケールモデル',
    group: 'model',
    meaning: '画像を高解像度にする専用モデル（ESRGAN 系など）。拡散モデルとは別物。',
    runtime: 'アップスケール用ネットワーク',
    producedBy: ['Load Upscale Model'],
    consumedBy: ['Upscale Image (using Model)'],
    stroke: '#7a5530',
    fill: '#f4ece3',
    uiColor: null,
  },
  {
    id: 'CONDITIONING',
    label: '条件付け',
    group: 'data',
    meaning: '「何を描くか」の指示。プロンプトを数値にしたものに、ControlNet などの追加情報が付く。',
    runtime: 'list[[Tensor[B, トークン数, 次元], dict]]（埋め込みと付加情報の組のリスト）',
    producedBy: ['CLIP Text Encode', 'Apply ControlNet', 'Conditioning (Combine)'],
    consumedBy: ['KSampler', 'Apply ControlNet', 'Conditioning (Combine)'],
    stroke: '#a64b06',
    fill: '#fff0d8',
    uiColor: '#FFA931',
  },
  {
    id: 'LATENT',
    label: '潜在画像',
    group: 'data',
    meaning: '縦横 1/8 に縮めた画像の「設計図」。サンプリングはこの空間で行う。',
    runtime: 'dict {"samples": Tensor[B, C, H/8, W/8], …}（C は SD1.5・SDXL で 4、SD3・Flux で 16）',
    producedBy: ['Empty Latent Image', 'VAE Encode', 'KSampler'],
    consumedBy: ['KSampler', 'VAE Decode', 'Upscale Latent'],
    stroke: '#a3238e',
    fill: '#fce7f8',
    uiColor: '#FF9CF9',
  },
  {
    id: 'IMAGE',
    label: '画像',
    group: 'data',
    meaning: '目に見える画像。読み込み・保存・プレビュー・前処理はこの型で行う。',
    runtime: 'Tensor[B, H, W, C]（float32、値は 0〜1、C は 3）',
    producedBy: ['VAE Decode', 'Load Image', 'Upscale Image (using Model)'],
    consumedBy: ['Save Image', 'Preview Image', 'VAE Encode', 'Apply ControlNet'],
    stroke: '#1665a8',
    fill: '#dceefb',
    uiColor: '#64B5F6',
  },
  {
    id: 'MASK',
    label: 'マスク',
    group: 'data',
    meaning: '画像のどこを描き直すかを示す白黒の領域。',
    runtime: 'Tensor[B, H, W]（float32、値は 0〜1）',
    producedBy: ['Load Image', 'Convert Image to Mask'],
    consumedBy: ['VAE Encode (for Inpainting)', 'Set Latent Noise Mask'],
    stroke: '#2f7a4d',
    fill: '#e3f5eb',
    uiColor: '#81C784',
  },
  {
    id: 'NOISE',
    label: 'ノイズ',
    group: 'sampling',
    meaning: 'サンプリングの出発点になるノイズの作り方（シードを含む）。',
    runtime: 'ノイズ生成オブジェクト',
    producedBy: ['RandomNoise', 'DisableNoise'],
    consumedBy: ['SamplerCustomAdvanced'],
    stroke: '#52647c',
    fill: '#e6edf6',
    uiColor: null,
  },
  {
    id: 'GUIDER',
    label: 'ガイダー',
    group: 'sampling',
    meaning: 'モデルの予測をプロンプトへどう寄せるか（CFG など）をまとめた部品。',
    runtime: 'ガイダーオブジェクト（MODEL と CONDITIONING を内包）',
    producedBy: ['CFGGuider', 'BasicGuider'],
    consumedBy: ['SamplerCustomAdvanced'],
    stroke: '#52647c',
    fill: '#e6edf6',
    uiColor: null,
  },
  {
    id: 'SAMPLER',
    label: 'サンプラー',
    group: 'sampling',
    meaning: '1歩ごとにノイズをどう減らすかの計算方法（euler など）。',
    runtime: 'サンプラーオブジェクト',
    producedBy: ['KSamplerSelect'],
    consumedBy: ['SamplerCustomAdvanced'],
    stroke: '#52647c',
    fill: '#e6edf6',
    uiColor: null,
  },
  {
    id: 'SIGMAS',
    label: 'シグマ列',
    group: 'sampling',
    meaning: '各ステップでのノイズの強さの並び。スケジューラーが作る。',
    runtime: 'Tensor[ステップ数 + 1]（大きい値から 0 へ下がる）',
    producedBy: ['BasicScheduler', 'KarrasScheduler', 'SplitSigmas'],
    consumedBy: ['SamplerCustomAdvanced', 'SplitSigmas'],
    stroke: '#52647c',
    fill: '#e6edf6',
    uiColor: null,
  },
  {
    id: 'INT',
    label: '整数',
    group: 'primitive',
    meaning: 'seed・steps・幅・高さなど。ふだんはウィジェットとしてノードに表示される。',
    runtime: 'int',
    producedBy: ['Primitive', '数値ノード'],
    consumedBy: ['ウィジェットを入力に変えたソケット'],
    stroke: '#52647c',
    fill: '#eef1f5',
    uiColor: null,
  },
  {
    id: 'FLOAT',
    label: '小数',
    group: 'primitive',
    meaning: 'cfg・denoise・LoRA の強さなど。',
    runtime: 'float',
    producedBy: ['Primitive', '数値ノード'],
    consumedBy: ['ウィジェットを入力に変えたソケット'],
    stroke: '#52647c',
    fill: '#eef1f5',
    uiColor: null,
  },
  {
    id: 'STRING',
    label: '文字列',
    group: 'primitive',
    meaning: 'プロンプトやファイル名の接頭辞など。',
    runtime: 'str',
    producedBy: ['Primitive', 'テキストノード'],
    consumedBy: ['ウィジェットを入力に変えたソケット'],
    stroke: '#52647c',
    fill: '#eef1f5',
    uiColor: null,
  },
];

export const SOCKET_TYPE_MAP: ReadonlyMap<string, SocketType> = new Map(
  SOCKET_TYPES.map((type) => [type.id, type]),
);

export function getSocketType(id: string): SocketType | undefined {
  return SOCKET_TYPE_MAP.get(id);
}

/** "model: MODEL" → { name: 'model', type: 'MODEL' }、"LATENT" → { name: null, type: 'LATENT' } */
export function parseSocket(declaration: string): { name: string | null; type: string } {
  const index = declaration.indexOf(':');
  if (index === -1) return { name: null, type: declaration.trim() };
  return {
    name: declaration.slice(0, index).trim(),
    type: declaration.slice(index + 1).trim(),
  };
}
