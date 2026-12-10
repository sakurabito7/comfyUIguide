# ComfyUI 仕組みガイド

ComfyUI を使う人向けに、ノードの組み合わせを**図・データ型・共通作例**で理解できるようにする学習サイトです。
中心の主張は「txt2img・img2img・インペイント・LoRA・ControlNet は、どれも同じ KSampler を使っていて、
違うのは KSampler に渡す MODEL・CONDITIONING・LATENT の作り方だけ」です。

構成は `C:\data\20260920_studyLLM`（Transformer 内部構造ガイド）を踏襲しています。
計画とサイトマップは [docs/implementation-plan.md](docs/implementation-plan.md) にあります。

## ページ

| パス | 内容 |
|---|---|
| `/` | 全体の地図（図）と、KSampler に集まる 3 つの入力 |
| `/basics` | 基本ワークフロー（txt2img）の図と記事 7 本 |
| `/engine` | ComfyUI の仕組み（グラフ・キュー・キャッシュ・ファイル）の図と記事 10 本 |
| `/sampling` | KSampler の中身の図と記事 7 本 |
| `/recipes` | 応用の地図（LoRA・ControlNet・img2img・インペイントなど）の図と記事 8 本 |
| `/recipes/{model,conditioning,latent,families}` | 応用の地図の 4 つの枠ごとのワークフロー図（テクニック 7 つ。基本ワークフローのどこにノードを挟むか） |
| `/families` | 系統別ワークフロー（画像・動画のモデル系統の一覧と見比べ表） |
| `/families/{slug}` | 系統ごとの代表的なワークフロー図・必要なファイル・設定の目安（`data/model-families.ts`） |
| `/external` | 外部サイトの使い方（図なし）。既存のワークフローを使う手順と、Civitai・Hugging Face からモデルを入れる手順の記事 3 本 |
| `/types` | データ型（ソケットの色）の一覧と、各型を作る記事・使う記事 |
| `/practice` | 接続練習。キャンバスでノードを自由に並べて線をつなぎ、型の判定・実行順・API 形式の JSON を確かめる |
| `/topics` | 記事の一覧（検索・絞り込み） |
| `/topics/{slug}` | 解説ページ（3 段階の深掘り・入出力・作例の JSON） |

## 起動

```bash
npm install
npm run dev      # http://localhost:3000
```

ビルド済みの静的出力を確かめるときは `npm run build` のあと `npm start`（`out/` を http://127.0.0.1:4321/ で配信）。

## 公開

```bash
npm run deploy   # ビルドして out/ を Cloudflare Pages（プロジェクト comfyui-guide）にアップロード
```

初回は `npx wrangler login` で Cloudflare にログインしておきます。

ページ遷移のとき、ブラウザは `/types/__next.types.__PAGE__.txt` のような名前で部分データを取りに来ますが、
Next.js はこれを `out/types/__next.types/__PAGE__.txt` に書き出します。
そのままでは静的ホスティングで 404 になり、遷移先の本文が表示されないことがあるため、
ビルド後（postbuild）に `scripts/flatten-segments.mjs` が同じ中身を点区切りの名前でも置きます。

## ビルドとテスト

```bash
npm run build     # prebuild で 図の抽出 → makezu の図の検査 → コンテンツ検証 を実行してから静的出力（out/）
npm test          # Vitest（コンテンツ・データ型・図の幾何・接続練習のロジック）
npm run typecheck
npm run test:e2e  # Playwright と axe（先に npm run build と npx playwright install chromium が必要）
```

E2E は `scripts/serve-out.mjs` で `out/` を配信し、デスクトップ幅とスマートフォン幅の両方で次を確かめます。

- 全ページが表示され、横にはみ出さない
- axe（WCAG 2.1 A/AA）で重大・深刻な違反がない
- 外部への通信を遮断しても表示できる
- 検索、左ナビの折りたたみ、接続練習の操作

## フォルダ

| 場所 | 中身 |
|---|---|
| `content/topics/*.mdx` | 記事（Front Matter に入出力・ウィジェット・前提記事を書く） |
| `public/assets/*-flow-ja.svg` | 図（makezu スキルで手書きした SVG） |
| `data/` | 図の登録（diagrams.ts）、データ型（socket-types.ts）、共通作例（example-workflow.ts）、接続練習のノード定義（nodes.ts） |
| `lib/` | 記事の読み込み・検証（content.ts・schema.ts）、図の処理、接続練習の判定（practice.ts） |
| `components/` | 画面の部品 |
| `tests/` `e2e/` | Vitest と Playwright のテスト |
| `docs/` | 計画、図の仕様、正確さの確認表 |

## 図

図は makezu スキルで `public/assets/{id}-flow-ja.svg` に作り、`data/diagrams.ts` に登録します。
`npm run check-diagrams` が makezu の `check_diagram.py` で全 SVG を検査し、エラーがあればビルドを止めます。
検査スクリプトの場所は既定で `~/.claude/skills/makezu/scripts/check_diagram.py`、環境変数 `MAKEZU_CHECKER` で変更できます。

クリックできるブロック（`<a class="node-link">`）の `aria-label` は、ブロックに見えている文字（見出しと補足）を
そのままの順で含め、最後に「（解説を開く）」か「（図を開く）」を付けます。
ソケット名やウィジェットの値のような細かい文字は、リンクの外の `<g class="node-deco" aria-hidden="true">` に置きます。
こうしないと、見えている文字と読み上げ名が食い違い、axe の label-content-name-mismatch に引っかかります。

## 記事の追加

`content/topics/{slug}.mdx` を 1 つ足すと、一覧・左ナビ・関連記事・前後ページ・検索に反映されます。
Front Matter の定義は [lib/schema.ts](lib/schema.ts)、使えるデータ型は [data/socket-types.ts](data/socket-types.ts)、
共通作例は [data/example-workflow.ts](data/example-workflow.ts) にあります。
記事で使える部品は [lib/mdx.tsx](lib/mdx.tsx) を参照してください（`<Level>`・`<NodeInterface>`・`<Socket>`・
`<ExampleSettings>`・`<ApiJson>`・`<CustomNodeDef>`・`<Callout>`・`<Misconception>`・`<VersionNote>` など）。

接続練習で使うノードの入出力は [data/nodes.ts](data/nodes.ts) にあり、記事の Front Matter と一致しているかを
`tests/practice.test.ts` が確かめます。記事の入出力を直したら、こちらも合わせてください。
