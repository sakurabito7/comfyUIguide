# ComfyUI 仕組みガイド 実装計画（案）

作成日: 2026-12-06 / 状態: レビュー待ち（まだ実装しない）

## 1. 目的と方針

ComfyUI を「なんとなく動かす」から「ノードの組み合わせを自分で組み立てられる」へ進むための学習サイト。

参照元 `C:\data\20260920_studyLLM`（Transformer 内部構造ガイド）の構成をそのまま踏襲する。
**参照元フォルダは読むだけで、一切書き込まない。** 流用するコードは本フォルダへコピーしてから改変する。

### サイトの中心となる主張（参照元の「学習と推論は同じ順伝播を共有」に相当）

> **txt2img・img2img・インペイント・LoRA・ControlNet……どのワークフローも、中央の同じ KSampler を使っている。
> 違うのは、KSampler に渡す 3 つの入力（MODEL・CONDITIONING・LATENT）の作り方だけ。**

この 1 枚の地図を最上位に置き、そこから各図・各ノードの解説へ降りていく。
応用テクニックは「3 つの入力のどれを変えるものか」で分類するので、新しいノードに出会っても置き場所が分かる。

## 2. 参照元との対応

| 参照元（Transformer ガイド） | 本サイト（ComfyUI ガイド） |
|---|---|
| LLM の全体像（階層0） | ComfyUI の全体像：3 つの入力が KSampler に集まる |
| 学習の全体像 / 推論の全体像（階層1） | 仕組み（実行エンジン） / 基本ワークフロー / 応用の地図 |
| Transformer の処理フロー（階層2） | KSampler の中身（ノイズ除去ループ） |
| 詳細ページ（27 本） | ノード・概念の解説ページ（32 本） |
| Tensor 形状チップ | **データ型チップ**（MODEL / CLIP / VAE / CONDITIONING / LATENT / IMAGE / MASK …）と実際のテンソル形状 |
| 入出力インターフェース表 | **ノードの入力・出力・ウィジェット表** |
| Python で表したインターフェース | **API 形式の JSON** と **カスタムノードの Python 定義**（`INPUT_TYPES` / `RETURN_TYPES`） |
| 共通例文「I have a pen」 | **共通作例**：同じプロンプト・seed・サイズを全ページで使い回す |
| サンプル実施（ブラウザ内ミニ Transformer） | **接続練習**：ブラウザ内でノードをつなぎ、型が合うかを判定する |
| 正確性チェックリスト | 取り違えやすい点のチェックリスト（denoise と steps、CFG と Flux Guidance など） |

## 3. サイトマップ

```text
/                         トップ：ComfyUI の全体像（図・階層0）
├─ /engine                ComfyUI の仕組み（図・階層1）       グラフ → キュー → 実行 → 出力
├─ /basics                基本ワークフロー txt2img（図・階層1） 既定の 7 ノード
│   └─ /sampling          KSampler の中身（図・階層2）        ノイズ除去ループ
├─ /recipes               応用の地図（図・階層1）              3 つの入力のどれを変えるか
├─ /practice              接続練習（ブラウザ内で型の合う・合わないを試す）
├─ /types                 データ型一覧（ソケットの色と中身の形）
├─ /topics                記事一覧・検索
│   └─ /topics/{slug}     解説ページ（テンプレート1つ）
└─ /about                 このサイトについて・対象バージョン・用語の表記
```

### 解説ページ（32 本・4 カテゴリ）

**仕組み（engine）10 本** ── `/engine` の図から降りる
| slug | タイトル |
|---|---|
| node-and-link | ノードとリンク |
| data-types | データ型とソケット |
| widgets-and-inputs | ウィジェットと入力（ウィジェットを入力に変換する） |
| queue-and-execution | キューと実行順序（出力ノードから逆にたどる） |
| execution-cache | 実行キャッシュ（変えたノードから先だけ再実行） |
| output-nodes | 出力ノード（Save / Preview） |
| workflow-files | ワークフローの保存形式（UI 形式 JSON・API 形式・PNG 埋め込み） |
| model-folders | モデルファイルの置き場所と extra_model_paths |
| custom-nodes | カスタムノードと ComfyUI-Manager |
| organizing-graphs | グループ・Reroute・サブグラフで整理する |

**基本ワークフロー（basics）7 本** ── `/basics` の図のブロック
| slug | タイトル |
|---|---|
| load-checkpoint | Load Checkpoint（MODEL・CLIP・VAE の 3 つに分かれる） |
| clip-text-encode | CLIP Text Encode（文字を CONDITIONING にする） |
| positive-negative | ポジティブとネガティブ |
| empty-latent-image | Empty Latent Image（白紙のキャンバス） |
| ksampler | KSampler |
| vae-decode | VAE Decode（潜在空間から画像へ） |
| save-and-preview | Save Image と Preview Image |

**サンプリング（sampling）7 本** ── `/sampling` の図のブロック
| slug | タイトル |
|---|---|
| latent-space | 潜在空間と VAE（なぜ 1/8 サイズで計算するか） |
| noise-and-seed | ノイズとシード |
| steps | ステップ数とノイズ除去の進み方 |
| cfg | CFG（プロンプトへの忠実度） |
| samplers-and-schedulers | サンプラーとスケジューラー |
| denoise | denoise（どこから描き直すか） |
| custom-sampling | SamplerCustomAdvanced（サンプリングを部品に分ける） |

**応用（recipes）8 本** ── `/recipes` の図のブロック
| slug | 変える入力 | タイトル |
|---|---|---|
| lora | MODEL・CLIP | LoRA |
| controlnet | CONDITIONING | ControlNet |
| conditioning-ops | CONDITIONING | Conditioning の結合・領域指定 |
| img2img | LATENT | img2img |
| inpainting | LATENT | インペイント（マスク） |
| hires-fix | LATENT | Hires fix（2 段階生成） |
| upscale-model | IMAGE（後段） | アップスケールモデル |
| model-families | 全体 | モデル系統ごとの違い（SD1.5 / SDXL / SD3.5 / Flux / 動画） |

## 4. 図（makezu スキルで作成）

すべて `public/assets/{id}-flow-ja.svg` に手書き SVG で作り、makezu の規則（縦の間隔 64px 以上・軸 24px 以上・
行きと帰りを別の辺へ・水平垂直のみ・CSS を図の ID でスコープ・凡例と読む向きの明記）に従う。

| 階層 | ID | 掲載 | 内容 | 読む向き |
|---|---|---|---|---|
| 0 | `comfy` | `/` | MODEL・CONDITIONING・LATENT の 3 本の流れが KSampler に集まり、VAE Decode → 出力へ。各流れの帯から下位の図へ降りる | 左 → 右 |
| 1 | `engine` | `/engine` | グラフ編集 → Queue → 検証 → 出力ノードから依存をたどる → キャッシュ判定 → 実行 → 履歴・プレビュー。「値を変えて再実行」のループ | 左 → 右、ループは上を戻る |
| 1 | `basics` | `/basics` | 既定ワークフロー 7 ノード。ソケットの型ごとに線の色を変える | 左 → 右 |
| 1 | `recipes` | `/recipes` | 応用テクニックを「どの入力を変えるか」の 3 列＋後段 1 列に配置 | 上 → 下 |
| 2 | `sampling` | `/sampling` | seed → ノイズ → （モデルが予測 → CFG で合成 → サンプラーが 1 歩進める）× steps → 完成した潜在 | 左 → 右、ステップのループに ①②③ |

色はデータ型で統一し、全図・データ型チップ・接続練習で同じ色を使う
（ComfyUI 本体のリンク色に寄せつつ、makezu の配色規則に合わせて明度を調整する）。

| 型 | 役割の色 |
|---|---|
| MODEL | 紫系 |
| CLIP | 黄系 |
| CONDITIONING | 橙系 |
| LATENT | ピンク系 |
| VAE | 赤系 |
| IMAGE | 青系 |
| MASK | 緑系 |
| フォーカス・現在位置 | `#0f62fe`（分類には使わない） |

検査は makezu の `check_diagram.py` を `prebuild` で全 SVG に実行し、エラーがあればビルドを止める。
加えて参照元と同じく SVG からノード定義 JSON を抽出し、リンク切れ・連番・記事との対応を検査する。

## 5. 解説ページのテンプレート

参照元と同じ「深掘り 3 段階」。

| Level | 初期表示 | 内容 |
|---|---|---|
| 1 概要 | 開く | 何をするノード／概念か・なぜ必要か・ワークフローのどこに置くか |
| 2 使い方 | 開く | 入力と出力（型チップ付きの表）・ウィジェットの意味と目安の値・共通作例での効果・よくある誤解・よく一緒につなぐノード |
| 3 中身 | 折りたたみ | 実際のデータの形（例: LATENT は `{"samples": [B, 4, H/8, W/8]}`）・API 形式 JSON・カスタムノードとしての Python 定義・必要なら数式（CFG など） |

Front Matter（`lib/schema.ts` を ComfyUI 用に作り替え）:

```yaml
title: KSampler
englishTitle: KSampler
slug: ksampler
category: basics            # engine / basics / sampling / recipes
section: sampler            # 図の data-section と同じ語彙
level: 1                    # 難易度 1=入門 2=標準 3=発展
order: 50
estimatedMinutes: 15
summary: 30 秒で分かる要約
prerequisites: [load-checkpoint, clip-text-encode, empty-latent-image]
related: [cfg, steps, denoise]
diagramNode: basics-ksampler
nodeClass: KSampler         # ComfyUI 内部のノード名（API 形式の class_type）。概念記事は null
inputs:  ["model: MODEL", "positive: CONDITIONING", "negative: CONDITIONING", "latent_image: LATENT"]
outputs: ["LATENT"]
widgets: [seed, control_after_generate, steps, cfg, sampler_name, scheduler, denoise]
changes: null               # recipes のみ: MODEL / CONDITIONING / LATENT / IMAGE
aliases: [ケーサンプラー, サンプラー]
tags: [サンプリング]
status: published
lastReviewed: 2026-12-06
---
```

`inputs` / `outputs` の型は `data/socket-types.ts` に定義した型だけを許し、図のノードの型・接続練習の定義と一致することをテストで検査する
（参照元の「記事の形状宣言とデモの出力形状が一致すること」に相当）。

## 6. 接続練習（/practice）

参照元の「サンプル実施」に相当。画像生成はしない（ブラウザ内で完結、外部通信なし）。

- ノードの一覧から追加し、出力ソケットから入力ソケットへドラッグ（またはクリック 2 回）でつなぐ
- 型が合わない接続は理由付きで拒否する（例: 「VAE Decode の samples は LATENT です。IMAGE はつなげません」）
- 「Queue」を押すと、出力ノードから依存をたどる実行順を ①②③ で表示し、未接続の必須入力を指摘する
- 課題を用意: 「txt2img を組む」「img2img に変える」「LoRA を挟む」「Hires fix を足す」
- 完成したグラフを API 形式 JSON で表示し、Copy できる
- ノード定義は記事の Front Matter と同じデータ（`data/nodes.ts`）から作り、両者のずれをテストで検出する

## 7. 技術構成（参照元と同じ）

| 項目 | 採用 |
|---|---|
| フレームワーク | Next.js 16 App Router（`output: 'export'` で静的出力） |
| 言語 | TypeScript（strict） |
| 記事 | MDX + gray-matter + zod 検証 + next-mdx-remote/rsc |
| 数式 | remark-math + rehype-katex（CFG などの Level 3 のみ） |
| コード装飾 | rehype-pretty-code（JSON / Python） |
| 検索 | ビルド時に索引を作り MiniSearch |
| スタイル | CSS Modules + CSS 変数トークン |
| 図 | 手書き SVG（makezu）をインライン展開。Enter キー遷移を自前処理 |
| テスト | Vitest（コンテンツ・図の幾何・型の整合）/ Playwright + axe（E2E・375px 幅・アクセシビリティ） |

参照元から流用する主な部品: AppShell・SiteHeader・SideNav・Breadcrumbs・TableOfContents・
LevelTabs・Callout・PrevNext・RelatedTopics・PrerequisiteGraph・TopicExplorer・ReadingProgress・InlineDiagram・
DiagramNodeList・MiniLocator・DiagramKeyboardSupport、`lib/` の content / graph / toc / mdx / diagram-svg、抽出スクリプト。

新規に作る部品: `SocketType`（型チップ）・`NodeInterface`（入出力・ウィジェット表）・`WidgetTable`・
`ApiJson`（API 形式 JSON の枠）・`CustomNodeDef`（Python 定義の枠）・`WorkflowSnippet`（小さなノード図）・`Practice/*`。

## 8. ディレクトリ構成

```text
C:\data\20261206_comfyUI\
  app/              トップ・engine・basics・sampling・recipes・practice・types・topics・about
  components/       参照元から流用＋新規部品
  content/topics/   解説記事（MDX 32 本）
  data/             socket-types.ts / nodes.ts / diagrams.ts / example-workflow.ts（共通作例）
  lib/              schema・content・graph・toc・mdx・diagram・practice（接続判定）
  public/assets/    図の SVG（5 枚）
  scripts/          SVG 抽出・makezu 検査の呼び出し
  tests/  e2e/      Vitest / Playwright
  docs/             本計画・正確性チェックリスト・図の仕様（参照元から移植）
```

## 9. 進め方（フェーズ）

各フェーズの終わりにブラウザで確認してもらい、次へ進む。

| # | 内容 | 終了条件 |
|---|---|---|
| 1 | 土台: Next.js 雛形、参照元部品の移植、スキーマ・データ型定義、検査の仕組み | `npm run build` と `npm test` が通る（記事 0 本） |
| 2 | 図: 階層0 `comfy` と階層1 `basics` を makezu で作成、トップと `/basics` に掲載 | makezu 検査エラー 0、375px で崩れない |
| 3 | 記事: 基本ワークフロー 7 本＋データ型一覧 `/types` | 図の全ブロックから記事へ遷移できる |
| 4 | 図と記事: `sampling`（図＋7 本）と `engine`（図＋10 本） | リンク・前提知識の循環なし |
| 5 | 図と記事: `recipes`（図＋8 本） | 全 32 本公開 |
| 6 | 接続練習 `/practice` と課題 4 つ | 型判定・実行順・JSON 出力のテストが通る |
| 7 | 仕上げ: 検索・前後ナビ・アクセシビリティ・E2E・README | Playwright + axe が全ページ通る |

## 10. 決めておきたいこと（仮の前提）

| 項目 | 仮の前提 |
|---|---|
| 対象読者 | ComfyUI を一度は起動し、既定のワークフローで画像を出したことがある人 |
| 対象バージョン | 2026 年時点の ComfyUI 本体と新フロントエンド（サブグラフあり） |
| 主に扱うモデル | SDXL を基準に説明し、SD1.5 / SD3.5 / Flux / 動画系との違いは `model-families` で扱う |
| カスタムノード | 本体ノードで説明する。ControlNet の前処理など必須のものだけカスタムノードとして紹介 |
| 画面写真 | 使わない（バージョンで変わるため）。ノードは SVG の図で描く |
| 公開先 | まずローカル（`npm run dev`）。公開はあとで決める |
