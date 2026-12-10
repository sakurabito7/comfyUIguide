import type { Category } from "@/lib/schema";
import { MODEL_FAMILIES } from "@/data/model-families";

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
 *   階層2  recipe-*  応用テクニックごとのワークフロー（/recipes/{group} に枠ごとにまとめて載せる）
 *   階層2  family-*  モデル系統ごとの代表的なワークフロー（/families/{slug}。一覧は data/model-families.ts）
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
  /**
   * 記事の上の小さな地図（MiniLocator）に出すか。既定は出す。
   * 系統別ワークフローの図は KSampler などの基本ノードをどれも含むため、
   * 出すと基本の記事に十数枚の地図が並んでしまう。そこで出さない。
   */
  locator?: boolean;
};

export const DIAGRAMS: DiagramMeta[] = [
  {
    id: "comfy",
    title: "ComfyUI の全体像",
    description:
      "MODEL・CONDITIONING・LATENT の 3 本の流れが KSampler に集まり、VAE Decode で画像になって保存される。どのワークフローもこの形の変形。",
    page: "/",
    category: null,
    level: 0,
    parents: [],
  },
  {
    id: "basics",
    title: "基本ワークフロー（txt2img）",
    description:
      "既定のワークフローの 7 ノードを、ソケットとウィジェット（共通作例の値）まで描いた図。線の色はデータ型。ノードをクリックすると解説ページへ進みます。",
    page: "/basics",
    category: "basics",
    level: 1,
    parents: ["comfy"],
  },
  {
    id: "engine",
    title: "ComfyUI の仕組み",
    description:
      "実行ボタンを押すと、グラフがサーバーへ送られ、出力ノードから逆にたどって必要なノードだけが実行され、結果が画面に返る。下の枠はグラフを作る部品とディスク上のファイル。",
    page: "/engine",
    category: "engine",
    level: 1,
    parents: ["comfy"],
  },
  {
    id: "sampling",
    title: "KSampler の中身",
    description:
      "潜在画像に seed から作ったノイズを加え、①予測 → ②CFG で合成 → ③1 歩進める、を steps の回数だけくり返す。くり返しの予定表は steps と scheduler から作られ、denoise が開始位置を決める。",
    page: "/sampling",
    category: "sampling",
    level: 2,
    parents: ["comfy", "basics"],
  },
  {
    id: "recipes",
    title: "応用の地図",
    description:
      "応用のテクニックを、KSampler へのどの入力（MODEL・CONDITIONING・LATENT）を作り替えるかで分けた地図。どれも同じ KSampler に入り、画像になってからの拡大は後処理として別に並ぶ。",
    page: "/recipes",
    category: "recipes",
    level: 1,
    parents: ["comfy"],
  },
];

// 応用の地図の 4 つの枠を、テクニックごとのワークフロー図に分けたもの。
// 基本ワークフローの 7 ノードを灰色で描き、足すノードを色の枠で示す（どこに挟むかが分かるように）。
// ページへの割り当ては data/recipe-groups.ts。
const RECIPE_DIAGRAMS: {
  id: string;
  title: string;
  description: string;
  page: string;
}[] = [
  {
    id: "recipe-lora",
    title: "LoRA を足したワークフロー",
    description:
      "Load Checkpoint と、KSampler・CLIP Text Encode の間に LoraLoader を 1 つ挟む。MODEL と CLIP の両方を LoraLoader に通す。",
    page: "/recipes/model",
  },
  {
    id: "recipe-controlnet",
    title: "ControlNet を足したワークフロー",
    description:
      "CLIP Text Encode と KSampler の間に Apply ControlNet を挟み、ControlNet のモデルとヒント画像を横から入れる。",
    page: "/recipes/conditioning",
  },
  {
    id: "recipe-conditioning-ops",
    title: "領域指定と結合を足したワークフロー",
    description:
      "プロンプトごとに Conditioning (Set Area) で場所を決め、Conditioning (Combine) でまとめてから KSampler の positive へ入れる。",
    page: "/recipes/conditioning",
  },
  {
    id: "recipe-img2img",
    title: "img2img のワークフロー",
    description:
      "Empty Latent Image の代わりに Load Image → VAE Encode を KSampler の latent_image へ入れ、denoise を 1 より小さくする。",
    page: "/recipes/latent",
  },
  {
    id: "recipe-inpainting",
    title: "インペイントのワークフロー",
    description:
      "img2img と同じく画像を VAE Encode し、Set Latent Noise Mask で Load Image のマスクを添えてから KSampler へ入れる。",
    page: "/recipes/latent",
  },
  {
    id: "recipe-hires-fix",
    title: "Hires fix のワークフロー",
    description:
      "1 台目の KSampler の結果を Upscale Latent By で拡大し、2 台目の KSampler（denoise 0.5 前後）で描き直す。",
    page: "/recipes/latent",
  },
  {
    id: "recipe-model-families",
    title: "モデル系統を替えたワークフロー（Flux dev）",
    description:
      "Load Checkpoint を部品ごとの 3 つのローダーに分け、FluxGuidance と EmptySD3LatentImage を使う。KSampler の cfg は 1.0。",
    page: "/recipes/families",
  },
];

DIAGRAMS.push(
  ...RECIPE_DIAGRAMS.map((diagram): DiagramMeta => ({
    ...diagram,
    category: null,
    level: 2,
    parents: ["recipes"],
  })),
);

// 系統別ワークフロー。1 系統 = 1 ページ = 1 枚の図
DIAGRAMS.push(
  ...MODEL_FAMILIES.map((family): DiagramMeta => ({
    id: family.diagramId,
    title: family.diagramTitle,
    description: family.diagramDescription,
    page: `/families/${family.slug}`,
    category: null,
    level: 2,
    parents: ["basics"],
    locator: false,
  })),
);

export function getDiagramMeta(id: string): DiagramMeta | undefined {
  return DIAGRAMS.find((diagram) => diagram.id === id);
}

/** カテゴリに対応する図（まだ作っていなければ undefined） */
export function getDiagramForCategory(
  category: Category,
): DiagramMeta | undefined {
  return DIAGRAMS.find((diagram) => diagram.category === category);
}
