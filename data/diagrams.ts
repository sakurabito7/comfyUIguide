import type { Category } from '@/lib/schema';

/**
 * サイトが持つ図の一覧（階層構造）。
 *
 * 図そのもの（ノードの座標・リンク）は public/assets/{id}-flow-ja.svg が唯一の情報源で、
 * ここで管理するのは「どの図がどのページに載り、どの図の下位にあるか」というサイト構造だけ。
 *
 *   階層0  comfy     ComfyUI の全体像（3 つの入力が KSampler に集まる）
 *   階層1  engine    ComfyUI の仕組み（グラフ → キュー → 実行 → 出力）
 *   階層1  basics    基本ワークフロー txt2img（既定の 7 ノード）
 *   階層1  recipes   応用の地図（3 つの入力のどれを変えるか）
 *   階層2  sampling  KSampler の中身（ノイズ除去ループ）
 *
 * 図は makezu スキルで作り、できたものからここへ足す。
 * SVG とここは1対1必須で、片方だけだとビルド時の検査で失敗する（lib/content.ts）。
 */

export type DiagramMeta = {
  /** public/assets/{id}-flow-ja.svg の {id} と一致させる */
  id: string;
  /** 図の見出し */
  title: string;
  /** 一言説明 */
  description: string;
  /** この図を主に掲載するページ */
  page: string;
  /** 対応するカテゴリ。全体像（comfy）のようにカテゴリを持たない図は null */
  category: Category | null;
  /** 階層。0 が最上位 */
  level: 0 | 1 | 2;
  /** 1つ上の図。複数の図から参照される場合は複数 */
  parents: string[];
};

export const DIAGRAMS: DiagramMeta[] = [
  {
    id: 'comfy',
    title: 'ComfyUI の全体像',
    description:
      'MODEL・CONDITIONING・LATENT の 3 本の流れが KSampler に集まり、VAE Decode で画像になって保存される。どのワークフローもこの形の変形。',
    page: '/',
    category: null,
    level: 0,
    parents: [],
  },
  {
    id: 'basics',
    title: '基本ワークフロー（txt2img）',
    description:
      '既定のワークフローの 7 ノードを、ソケットとウィジェット（共通作例の値）まで描いた図。線の色はデータ型。ノードをクリックすると解説ページへ進みます。',
    page: '/basics',
    category: 'basics',
    level: 1,
    parents: ['comfy'],
  },
  {
    id: 'engine',
    title: 'ComfyUI の仕組み',
    description:
      '実行ボタンを押すと、グラフがサーバーへ送られ、出力ノードから逆にたどって必要なノードだけが実行され、結果が画面に返る。下の枠はグラフを作る部品とディスク上のファイル。',
    page: '/engine',
    category: 'engine',
    level: 1,
    parents: ['comfy'],
  },
  {
    id: 'sampling',
    title: 'KSampler の中身',
    description:
      '潜在画像に seed から作ったノイズを加え、①予測 → ②CFG で合成 → ③1 歩進める、を steps の回数だけくり返す。くり返しの予定表は steps と scheduler から作られ、denoise が開始位置を決める。',
    page: '/sampling',
    category: 'sampling',
    level: 2,
    parents: ['comfy', 'basics'],
  },
  {
    id: 'recipes',
    title: '応用の地図',
    description:
      '応用のテクニックを、KSampler へのどの入力（MODEL・CONDITIONING・LATENT）を作り替えるかで分けた地図。どれも同じ KSampler に入り、画像になってからの拡大は後処理として別に並ぶ。',
    page: '/recipes',
    category: 'recipes',
    level: 1,
    parents: ['comfy'],
  },
];

export function getDiagramMeta(id: string): DiagramMeta | undefined {
  return DIAGRAMS.find((diagram) => diagram.id === id);
}

/** カテゴリに対応する図（まだ作っていなければ undefined） */
export function getDiagramForCategory(category: Category): DiagramMeta | undefined {
  return DIAGRAMS.find((diagram) => diagram.category === category);
}
