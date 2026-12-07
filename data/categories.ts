import type { Category } from '@/lib/schema';

/**
 * カテゴリの紹介文。トップのカード・カテゴリページの見出しで共通に使う。
 * 図の説明（data/diagrams.ts）とは別に、図がまだ無い段階でも出せるようにここで持つ。
 */
export const CATEGORY_INFO: Record<
  Category,
  { title: string; lead: string; question: string; plannedCount: number }
> = {
  basics: {
    title: '基本ワークフロー（txt2img）',
    lead:
      'ComfyUI を開くと最初に出てくる 7 つのノードを、左から順にたどります。どのワークフローもこの形の変形なので、ここが全部の出発点です。',
    question: 'まず何がつながっているのか',
    plannedCount: 7,
  },
  engine: {
    title: 'ComfyUI の仕組み',
    lead:
      'ノードとリンク、データ型、キューに入れてから実行されるまでの流れ、変えたところだけ再計算するキャッシュ。画面の裏で何が起きているかを扱います。',
    question: 'なぜその順番で動くのか',
    plannedCount: 10,
  },
  sampling: {
    title: 'KSampler の中身',
    lead:
      'seed・steps・cfg・sampler・scheduler・denoise が、ノイズを少しずつ取り除くループのどこに効いているのかを分解します。',
    question: '数値を変えると何が変わるのか',
    plannedCount: 7,
  },
  recipes: {
    title: '応用の地図',
    lead:
      'LoRA・ControlNet・img2img・インペイント・Hires fix などを、KSampler へのどの入力を変えるテクニックかで分類します。',
    question: '新しいノードをどこに挟むのか',
    plannedCount: 8,
  },
  external: {
    title: '外部サイトの使い方',
    lead:
      'ワークフローは 1 から組むより、テンプレートや配布されているものを開いて直すほうがずっと多くなります。ワークフロー・チェックポイント・LoRA を Civitai や Hugging Face から手に入れ、ComfyUI で動かすまでの手順をまとめます。',
    question: 'どこから手に入れるのか',
    plannedCount: 3,
  },
};
