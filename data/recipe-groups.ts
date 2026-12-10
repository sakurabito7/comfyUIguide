import type { Section } from "@/lib/schema";

/**
 * 応用の地図（/recipes）の 4 つの枠。枠ごとに /recipes/{slug} のページを作り、
 * その枠のテクニックのワークフロー図（data/diagrams.ts の recipe-*）を並べる。
 */

export type RecipeDiagramEntry = {
  /** data/diagrams.ts の図の ID */
  diagramId: string;
  /** 解説記事の slug */
  topic: string;
  /** 基本ワークフローから何を変えるか（図の読み方） */
  points: string[];
};

export type RecipeGroup = {
  slug: string;
  title: string;
  /** 色分けに使う区分（地図の枠の色と同じ） */
  section: Section;
  lead: string;
  diagrams: RecipeDiagramEntry[];
  /** ページの最後に出す関連ページへのリンク */
  more?: { href: string; label: string; text: string };
};

export const RECIPE_GROUPS: RecipeGroup[] = [
  {
    slug: "model",
    title: "MODEL を変える",
    section: "change-model",
    lead: "描き手（MODEL）そのものを書き換えるテクニックです。Load Checkpoint と KSampler の間に 1 つノードを挟みます。",
    diagrams: [
      {
        diagramId: "recipe-lora",
        topic: "lora",
        points: [
          "足すのは LoraLoader 1 つです。Load Checkpoint の MODEL と CLIP を、LoraLoader の model と clip へつなぎます。",
          "LoraLoader の MODEL を KSampler の model へ、CLIP を 2 つの CLIP Text Encode の両方へつなぎます。",
          "複数の LoRA を使うときは、LoraLoader を数珠つなぎにします。VAE・Empty Latent Image・KSampler の設定はそのままです。",
        ],
      },
    ],
  },
  {
    slug: "conditioning",
    title: "CONDITIONING を変える",
    section: "change-conditioning",
    lead: "描く指示（CONDITIONING）に情報を足したり、効く場所を絞ったりするテクニックです。CLIP Text Encode と KSampler の間にノードを挟みます。",
    diagrams: [
      {
        diagramId: "recipe-controlnet",
        topic: "controlnet",
        points: [
          "足すのは Load ControlNet Model・Load Image・Apply ControlNet の 3 つです。",
          "ポジティブとネガティブの両方の CONDITIONING を Apply ControlNet に通してから、KSampler の positive と negative へつなぎます。",
          "MODEL と LATENT は基本ワークフローのままです。ControlNet のモデルは、使うチェックポイントと同じ系統のものを選びます。",
        ],
      },
      {
        diagramId: "recipe-conditioning-ops",
        topic: "conditioning-ops",
        points: [
          "プロンプトごとに CLIP Text Encode と Conditioning (Set Area) を用意し、効かせる長方形（幅・高さ・位置）を決めます。",
          "場所を決めた条件は、Conditioning (Combine) で 1 つにまとめてから KSampler の positive へつなぎます。",
          "ネガティブ・MODEL・LATENT はそのままです。",
        ],
      },
    ],
  },
  {
    slug: "latent",
    title: "LATENT を変える",
    section: "change-latent",
    lead: "白紙ではない潜在画像から描き始めるテクニックです。KSampler の latent_image に入れるものを作り替え、denoise を下げます。",
    diagrams: [
      {
        diagramId: "recipe-img2img",
        topic: "img2img",
        points: [
          "Empty Latent Image の代わりに、Load Image → VAE Encode の LATENT を KSampler の latent_image へつなぎます。",
          "VAE Encode の vae には、Load Checkpoint の VAE（VAE Decode と同じもの）をつなぎます。",
          "KSampler の denoise を 1 より小さく（0.5〜0.7 くらい）します。下げるほど元の画像が残ります。",
        ],
      },
      {
        diagramId: "recipe-inpainting",
        topic: "inpainting",
        points: [
          "img2img の形に Set Latent Noise Mask を 1 つ足し、Load Image の MASK を mask へつなぎます。",
          "マスクは、Load Image の画像を右クリックして開くマスクエディターで塗れます。",
          "物を消す・まったく違う物に置き換えるときは、VAE Encode (for Inpainting) を使い denoise を 1.0 にします（記事を参照）。",
        ],
      },
      {
        diagramId: "recipe-hires-fix",
        topic: "hires-fix",
        points: [
          "1 台目の KSampler の LATENT を Upscale Latent By で拡大し、2 台目の KSampler の latent_image へつなぎます。",
          "2 台目の model・positive・negative には、1 台目と同じものをつなぎます。denoise は 0.4〜0.6 が目安です。",
          "VAE Decode は 2 台目の後ろへ移します。",
        ],
      },
    ],
  },
  {
    slug: "families",
    title: "3 つとも変わる",
    section: "model-family",
    lead: "モデルの系統（SD1.5・SDXL・SD3.5・Flux など）を替えると、MODEL・CONDITIONING・LATENT の 3 つがまとめて変わります。KSampler そのものは同じです。",
    diagrams: [
      {
        diagramId: "recipe-model-families",
        topic: "model-families",
        points: [
          "SD1.5 と SDXL は Load Checkpoint 1 つで読めるので、基本ワークフローと同じ形のままです。",
          "Flux は部品が別々のファイルなので、Load Checkpoint の代わりに Load Diffusion Model・DualCLIPLoader・Load VAE で読みます。",
          "ポジティブの条件に FluxGuidance を挟み、KSampler の cfg は 1.0 にします。白紙の潜在画像は EmptySD3LatentImage で作ります。",
        ],
      },
    ],
    more: {
      href: "/families",
      label: "系統別ワークフロー",
      text: "SD1.5・SDXL・SD3.5・FLUX・Qwen-Image などの画像モデルと、Wan・Hunyuan Video などの動画モデルを、系統ごとの図で見比べられます。",
    },
  },
];

export function getRecipeGroup(slug: string): RecipeGroup | undefined {
  return RECIPE_GROUPS.find((group) => group.slug === slug);
}
