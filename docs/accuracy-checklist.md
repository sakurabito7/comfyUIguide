# 正確性チェックリスト

記事を追加・修正するときに、この一覧を上から確認してください。
ノード名・入出力・既定値は、記憶ではなく ComfyUI 本体のソースで確かめます。

## 確かめる場所

| 確かめたいこと | ソース（comfyanonymous/ComfyUI） |
|---|---|
| 基本ノードの入出力・既定値・表示名 | `nodes.py`（`INPUT_TYPES`、`NODE_DISPLAY_NAME_MAPPINGS`） |
| SamplerCustomAdvanced まわり | `comfy_extras/nodes_custom_sampler.py` |
| sampler・scheduler の名前、denoise の扱い | `comfy/samplers.py` |
| モデルのフォルダ名 | `folder_paths.py` |
| 実行順・キャッシュ・エラー文 | `execution.py` |
| SD3・Flux 用のノード | `comfy_extras/nodes_sd3.py`、`nodes_flux.py` |

新しい版では `comfy_api` の `define_schema` 形式で書かれたノードもあります。両方の書き方を探してください。

## 書き方

- [ ] 表示名と内部名（class_type）を区別している。表示名は版で変わるので、内部名も添える
  - 例：LoraLoader の表示名は「Load LoRA (Model and CLIP)」、「Load LoRA」は LoraLoaderModelOnly
  - 例：ControlNetApplyAdvanced の表示名は「Apply ControlNet」、旧 ControlNetApply は非推奨
- [ ] 「ノードの既定値」と「既定のワークフローの値」を混同していない
  - 例：Empty Latent Image のノードの既定は 1024×1024、既定のワークフローでは 512×512
  - 例：KSampler の scheduler の選択肢の先頭は simple、既定のワークフローでは normal
- [ ] フロントエンド（画面）の動きと、サーバー（Python）の動きを区別している
  - control_after_generate、サブグラフ、UI 形式の JSON は画面側。版で変わりやすいので `<VersionNote>` を添える
- [ ] カスタムノードの機能を、本体の機能として書いていない
  - 例：Canny は本体（Detect Edges (Canny)）、OpenPose・Depth のプリプロセッサーはカスタムノード
- [ ] API 形式の JSON の class_type・入力名が本体と一致している
- [ ] 数値の例（sigma など）は、どのモデル・どの設定の値かを書いている

## 照合済み（2026-12-06、ComfyUI master）

次は本体のソースと照らし合わせて確かめました。

- VAEEncodeForInpaint の grow_mask_by の既定値 6
- ControlNetApplyAdvanced の入力（vae は省略可）と既定値
- UNETLoader の weight_dtype の選択肢、DualCLIPLoader の type "flux"、TripleCLIPLoader、BasicGuider
- PrimitiveInt が本体にあること
- SD1.5 系の sigma の範囲（約 14.61 〜 0.0292）
- PreviewImage が temp に書き、temp は起動時に消されること
- LatentUpscaleBy の選択肢と scale_by の既定値 1.5
- SamplerCustomAdvanced と部品ノードの入出力
- denoise が 1 未満のとき、`int(steps / denoise)` 歩の予定表の後ろ `steps + 1` 個を使うこと
- KSampler の既定値（seed 0・steps 20・cfg 8.0・denoise 1.0）
- 出力ノードがないときのエラー「Prompt has no outputs」
- 記事の JSON に出てくる class_type がすべて本体に実在すること
- `data/nodes.ts` の入出力・既定値・範囲

フロントエンド側のため未照合：control_after_generate の既定値（randomize）、UI 形式の JSON の細部。

## 自動で検査される項目

次はテストが落ちるため、手で確認する必要はありません（`npm run validate`、`npm test`）。

- Front Matter の必須項目・書式、使えるデータ型
- 前提知識・関連記事の参照切れと循環
- 図の SVG のリンク切れ、makezu の幾何の規則
- 共通作例の値と、記事の JSON の値の一致
- 接続練習のノード定義（`data/nodes.ts`）と記事の入出力の一致
