# 図の作成仕様

このサイトの処理フロー図（`public/assets/*-flow-ja.svg`）をどう作っているかをまとめたもの。
**他のサイトへ持ち出して使えるように書いてある。** このリポジトリに依存する部分は最後の章に分けた。

---

## 0. この仕様が解こうとしている問題

処理フロー図は、きれいに描けているように見えて**「向きが読めない」「どこを指しているか分からない」**という失敗をしやすい。
原因はほぼ次の4つで、どれも**目視では気づきにくく、座標を測ると機械的に検出できる**。

| 失敗 | 見た目 | 原因 |
|---|---|---|
| 双方向の矢印に見える | `A ◀━━▶ B` | 行きの線と帰りの線が同じ直線上に並んでいる |
| 矢印が「矢じりだけ」になる | 三角形が置いてあるだけ | 箱の間隔が矢じりの長さより狭い |
| 直角の角と矢じりが一体に見える | 「く」の字の塊 | 角から箱までの距離が矢じりより短い |
| 何を指しているか分からない | 矢じりが箱の中に埋まる | 線の終点を箱の辺より内側に置いた |

本仕様の中心は **3章（幾何の規則）** で、ここを守るかどうかで読みやすさがほぼ決まる。
残りは、それを壊さずに運用し続けるための仕組み。

---

## 1. 前提の選択

### 1.1 なぜ手書きの SVG なのか

Mermaid・Graphviz などの自動レイアウトは使っていない。理由は3つ。

1. **間隔を1pxで制御できないと3章の規則を守れない。** 自動レイアウトは箱の間隔を内部ルールで決めるため、矢じりの長さとの関係を保証できない。
2. **意味のある配置ができない。** 「学習と推論が中央の同じ計算を共有している」ような主張は、自動配置では表現できない。
3. **座標をテストできる。** テキストファイルなので、座標を読んで検査を書ける（9章）。

代償として描くのに手間がかかる。**図は数枚に絞り、1枚を作り込む**前提の仕様である。

### 1.2 なぜ図に階層を持たせるのか

1枚に詰め込むと、どの粒度の話をしているのか読み手が見失う。
**1枚の図は1つの粒度だけを扱い、詳しくはリンクで下位の図へ降りる。**

```
階層0  LLMの全体像          学習と推論が同じ順伝播を共有していることだけを示す
  ├ 階層1  学習の全体像      順伝播を内側に含むループ
  └ 階層1  推論の全体像      順伝播を1トークンずつ繰り返すループ
      └ 階層2  Transformerの処理フロー   順伝播そのもの（学習・推論の両方から降りてくる）
```

- 上位の図のブロックをクリック → 下位の図のページへ
- 末端のブロックをクリック → その解説記事へ

階層は**1本の木でなくてよい**。上の例では Transformer の図に学習と推論の両方から降りてくる。

### 1.3 「カード一覧」で代替しない

ブロックを縦並びのカード一覧にすると、**処理の順序と分岐が消える**ため図の意味がなくなる。
カード一覧は、狭い画面・支援技術向けの**補助**として図と併置する（7章）。

---

## 2. 座標系とキャンバス

- `viewBox="0 0 W H"` を必ず持つ。`width`/`height` は `viewBox` と同じ値を書く（単体で開いたときの既定サイズ）。
- 横幅は **1680〜1840**。日本語の本文を13〜17pxで入れても読める実寸になる。
- 高さは内容で決める（本サイトは 1200〜1400）。**縦は惜しまない。** 3章の間隔を確保するほうが優先。
- 座標はすべて**整数**。小数を混ぜると検査スクリプトの突き合わせが面倒になる。
- 線は**水平・垂直のみ**で引く。角の丸めが必要なときだけ `Q`（2次ベジェ）を1つ使う。斜め線は使わない。

```
推奨: M290 434 V486 H700 V614
不可: M290 434 L700 614
```

水平・垂直に限ると、座標から線分を機械的に取り出せる（9章のテストはこれに依存している）。

---

## 3. 幾何の規則 ★中核

### 3.1 矢じりの長さを知る

`<marker>` は既定で `markerUnits="strokeWidth"` なので、**矢じりの実寸は線の太さに比例する**。

```xml
<marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5"
        markerWidth="10" markerHeight="10" orient="auto-start-reverse">
  <path d="M 0 0 L 10 5 L 0 10 z" fill="#52647c"/>
</marker>
```

この定義のとき:

```
矢じりの長さ   = markerWidth × stroke-width = 10 × sw
終点からのはみ出し = (10 − refX)/10 × 10 × sw = 2 × sw
```

| stroke-width | 矢じりの長さ | はみ出し |
|---|---|---|
| 2 | **20px** | 4px |
| 2.5 | **25px** | 5px |
| 3 | **30px** | 6px |

`markerWidth="8"` だと矢じりが 16〜24px になり、A4相当に縮小したとき向きが潰れる。**`markerWidth="10"` を使う。**

### 3.2 矢じりの手前に「軸」を残す（最重要）

矢印は三角形ではなく**「線＋三角形」**で初めて向きが読める。

```
軸の長さ = 最終区間の長さ − 矢じりの長さ ≧ 24px
```

<!-- prettier-ignore -->
```
悪い（軸 0px）            良い（軸 34px）
   ┌───────               ┌───────
   ▼                      │
 ┌─────┐                  │
 │ 箱  │                  ▼
 └─────┘                ┌─────┐
                        │ 箱  │
                        └─────┘
```

### 3.3 箱と箱の間隔

3.2 から、縦に積んだ箱の間隔が逆算できる。

```
間隔 ≧ 矢じりの長さ + 軸24px + 余白6px
```

| stroke-width | 必要な最小間隔 | 本サイトの実値 |
|---|---|---|
| 2.5 | 55px | **64〜78px** |
| 3 | 60px | 64〜78px |

**64px を下限**として設計する。20〜44px は破綻する（このサイトも当初それで35箇所が読めなくなっていた）。

### 3.4 矢じりは箱の「辺」で止める

はみ出し（3.1）があるので、**パスの終点は箱の辺より手前**に置く。

```
箱の左辺が x = 1100、stroke-width 3（はみ出し 6px）のとき
   ✗  H1100   → 矢じりの先が箱の中へ6px刺さる
   ✗  H1200   → 矢じりが箱の中で終わり、何も指していない
   ✓  H1094   → 先端がちょうど辺に乗る
```

### 3.5 行きと帰りを同じ直線に置かない

**これが「双方向の矢印に見える」唯一の原因。**

```
✗  損失を測る ◀━━━━━━▶ 重みを更新する     同じ y に2本が重なっている

✓  損失を測る ──────▶ 重みを更新する
        ▲                   │
        └───────────────────┘            帰りは別の辺へ入れる
```

規則:

- **入る辺と出る辺を分ける。** 右辺から出たら、帰りは下辺か上辺から入れる。
- 向きが逆の2本は、**同じ直線上（±3px）で 40px 以内に近づけない**。
- 同じ向きの2本が1直線に並ぶのは**可**（1本の線に見えるだけで誤読しない）。

### 3.6 線で箱を貫かない

迂回させる。ラベルを串刺しにした線は、箱の背景色と同化して見落とされる。

```
✗  M440 312 H740 V554        途中の箱の中を横切っている
✓  M290 354 V392 H700 V554   箱の下を回り込む
```

### 3.7 長いループには途中に向きのしるしを置く

端から端まで目で追わないと向きが分からない線（概ね 300px 超）には、**進行方向を示す短い矢印**を途中に1つ置く。

```xml
<path class="loop"      d="M1250 350 V276 H290 V344"/>
<path class="loop-tick" d="M910 276 H890"/>   <!-- 20px の短い線＋矢じり。向きを示すためだけの印 -->
```

この印は 3.2 の対象外（短くてよい）。クラス名に `tick` を含めて検査から除外する。

### 3.8 読む向きを言葉でも書く

矢印だけに頼らない。**副題と凡例に進む向きを明記する。**

> 原典のEncoder–Decoder構成 ── 下の「入力トークン」から**上へ**読みます。

図が上から下でない場合（Transformer の図は下から上）は、さらに**余白に読む向きの矢印**を1本置く。

```xml
<path class="flowdir" d="M52 1291 V268"/>
<text class="flowdir-label" x="26" y="784" transform="rotate(-90 26 784)">
  処理はこの向きに進みます（下 → 上）
</text>
```

> `rotate(-90 cx cy)` したテキストのグリフは `cx` から `cx + フォントサイズ` の範囲を占める。回転後の見た目の位置は目視で確認すること。

### 3.9 順序を番号で示す

ループのある図では、矢印に **①②③④** を振る。向きの誤読に対する保険になる。

```xml
<text class="small step" x="452" y="474" fill="#0f766e">① 文を入れる</text>
<text class="small step" x="620" y="256" fill="#0f766e">④ 次のバッチへ戻る（何万回も繰り返す）</text>
```

ラベルは**線の上（または横）に置き、線に重ねない**。線との間隔は 10px 以上。

---

## 4. SVG の書き方

### 4.1 全体の骨格

```xml
<svg xmlns="http://www.w3.org/2000/svg" id="foo-flow"
     width="1680" height="1240" viewBox="0 0 1680 1240"
     aria-labelledby="foo-flow-title foo-flow-desc">
  <title id="foo-flow-title">図の名前</title>
  <desc id="foo-flow-desc">何を示している図か。各ブロックから詳細へ移動できます。</desc>
  <defs>
    <linearGradient id="foo-bg">…</linearGradient>
    <filter id="foo-shadow">…</filter>
    <marker id="foo-arrow" …>…</marker>
    <style>/* 4.2 参照 */</style>
  </defs>

  <rect width="1680" height="1240" fill="url(#foo-bg)"/>
  <text class="title" x="70" y="62">図の名前</text>
  <text class="subtitle" x="70" y="94">読む向きを含む一文</text>

  <!-- ブロック（<a> で包む。5章） -->
  <!-- 矢印 -->
  <!-- 凡例 -->
</svg>
```

### 4.2 CSS は必ず図のIDでスコープする

図はページに**インライン展開**される（6.1）。スコープしないと本文や他の図の CSS と衝突する。

```css
/* ✗ */  .node-title { … }
/* ✓ */  #foo-flow .node-title { … }
```

`<marker>` や `<filter>` の `id` も、同一ページに複数の図を置くなら**図ごとに接頭辞を付ける**（`#llm-arrow`, `#training-arrow`）。

### 4.3 クラスの役割

テキスト:

| クラス | 用途 | 指定 |
|---|---|---|
| `.title` | 図の名前 | `700 38px` / `#14243c` |
| `.subtitle` | 読む向きを含む一文 | `500 17px` / `#52647c` |
| `.section` | 帯の見出し | `700 24〜25px` / `#fff` |
| `.node-title` | ブロックの見出し **(抽出対象)** | `700 17px` / `#172840` / 中央寄せ |
| `.node-sub` | ブロックの補足 **(抽出対象)** | `500 13px` / `#52647c` / 中央寄せ |
| `.small` | 注記・凡例 | `600 13px` / `#52647c` |
| `.badge` | 「図を開く」等のバッジ | `700 12px` / `#fff` |
| `.step` | ①②③④ の順序ラベル | `700 14px` / 線と同色 |

線（いずれも `fill:none` ＋ `marker-end`）:

| クラス | 意味 | stroke-width | 破線 |
|---|---|---|---|
| `.arrow` | 主処理の流れ | 2.5 | — |
| `.loop` / `.train-loop` / `.infer-loop` | 繰り返しのループ | 3 | `9 6` |
| `.residual` | 残差接続 | 2 | `6 5` |
| `.cross` / `.cache` | 別系統の参照（Encoder出力・KV Cache） | 2.5〜3 | — |
| `.hint` | 補足の指し示し | 2 | `5 5` |
| `.flowdir` | 読む向きの明示（3.8） | 3 | — |
| `.*-tick` | 途中の向きのしるし（3.7） | ループと同じ | — |

ブロック:

```css
#foo-flow .node{filter:url(#foo-shadow);stroke-width:2;transition:stroke .15s,stroke-width .15s}
#foo-flow .node-link{cursor:pointer}
#foo-flow .node-link:hover .node,
#foo-flow .node-link:focus .node,
#foo-flow .node-link:focus-visible .node{stroke:#0f62fe;stroke-width:4}
#foo-flow .node-link:focus{outline:none}
#foo-flow .node-link.is-active .node{stroke:#0f62fe;stroke-width:5}
@media (prefers-reduced-motion: reduce){ #foo-flow .node{transition:none} }
```

### 4.4 色の割り当て

**色は装飾ではなく分類に使う。** 同じ意味には必ず同じ色を使い、図をまたいでも揃える。

| 役割 | 線・枠 | 塗り | 用途 |
|---|---|---|---|
| 共通の計算（順伝播） | `#1665a8` | `#dceefb` | どの図でも青。「同じものだ」と示す |
| 学習 | `#0f766e` / `#68b3aa` | `#e4f2f0` / `#d5ebe7` | 緑 |
| 推論 | `#a21a5e` / `#d489ac` | `#fbe8f0` | ピンク |
| 別系統の参照 | `#7c3aed` / `#9b72e6` | `#f3edff` | 紫（Encoder出力・KV Cache） |
| 残差・出力ヘッド | `#a15c16` / `#db8528` | `#ffe7cd` / `#fff0d8` | 橙 |
| 補足・無彩色 | `#8aa6a2` / `#52647c` | `#e6edf6` | 灰 |
| フォーカス・現在位置 | `#0f62fe` | — | 青（操作のための色。分類には使わない） |

> `.arrow` の色は図ごとにわずかに変えている（学習 `#4a6a66` / 推論 `#6b4a58`）。
> 無彩色に図のテーマ色をわずかに混ぜると、1ページに複数の図があっても取り違えにくい。

### 4.5 凡例を必ず入れる

下端に帯を置き、**使った線種をすべて**説明する。読む向きもここに書く（3.8）。

```xml
<rect x="70" y="1200" width="1540" height="26" rx="10" fill="#e6edf6"/>
<text class="small" x="90" y="1218" fill="#0f766e">緑＝学習（重みを決める）</text>
<text class="small" x="320" y="1218" fill="#a21a5e">ピンク＝推論（重みを使う）</text>
<text class="small" x="580" y="1218">破線＝繰り返しのループ　／　矢印は ①→②→③→④ の順に進みます　／　青枠と色付きの帯はクリックすると下位の図へ移動します。</text>
```

---

## 5. リンクの契約（`data-*` 属性）

クリックできるブロックは `<a>` で包み、**図の外から機械的に読める情報**を属性で持たせる。
この契約があるおかげで、ノード一覧・現在位置表示・リンク切れ検査がすべて SVG から自動生成できる。

```xml
<a class="node-link"
   href="/topics/cross-entropy-loss"
   aria-label="交差エントロピー損失の詳細"
   tabindex="0"
   data-node-id="llm-loss"
   data-slug="cross-entropy-loss"
   data-section="objective"
   data-flow-order="3">
  <rect class="node" x="620" y="350" width="300" height="84" rx="16" fill="#d5ebe7" stroke="#0f766e"/>
  <text class="node-title" x="770" y="385">損失を測る</text>
  <text class="node-sub"   x="770" y="408">予測と正解のずれ</text>
</a>
```

| 属性 | 必須 | 内容 |
|---|---|---|
| `href` | ✔ | 絶対パス。記事なら `/topics/{slug}` に統一 |
| `aria-label` | ✔ | リンクの読み上げ文。「〜の詳細」「〜を開く」 |
| `tabindex="0"` | ✔ | SVG の `<a>` は既定でフォーカスを受けないため明示 |
| `data-node-id` | ✔ | 図の中で一意のID。図のIDを接頭辞にすると衝突しない |
| `data-slug` | △ | 記事へのリンクのとき。`data-diagram` と**排他** |
| `data-diagram` | △ | 下位の図へのリンクのとき。`data-slug` と**排他** |
| `data-section` | ✔ | 分類。許可値を列挙して検査する |
| `data-flow-order` | ✔ | 入口から出口への順番。**1始まり・連番・欠番なし** |
| `data-node-title` | — | 見出しを `.node-title` 以外から取るときだけ |
| `data-node-sub` | — | 同上 |

内側には `<rect>` が1つ必要（座標の抽出元になる）。見出しは `.node-title`、補足は `.node-sub` から拾う。

**排他の理由:** 1つのブロックが記事と図の両方を指すと、読み手がどちらへ行くか予測できない。

---

## 6. ページへの埋め込み

### 6.1 インライン SVG にする（`<img>` / `<object>` は不可）

| 方式 | 結果 |
|---|---|
| `<img src="…svg">` | **SVG 内のリンクが一切機能しない** |
| `<object data="…svg">` | 入れ子の閲覧コンテキスト内で遷移し、**図の中にサイト全体が表示される** |
| `<iframe>` | 同上。加えて高さの制御が面倒 |
| **インライン展開** | ✔ リンク・フォーカス・ホバーがすべて機能する |

副作用として CSS と `id` が本文と同じ空間に入るので、4.2 のスコープが必須になる。

インライン展開するときは、**`<script>` と `on*` 属性が無いことをビルド時に検査**して、あれば例外でビルドを止める。自前の静的ファイルしか読まない場合でも入れておく。

### 6.2 狭い画面では縮小せずスクロールさせる

図を画面幅に合わせて縮小すると、13px の文字が読めなくなる。**最小幅を確保して横スクロール**させる。

```css
.scroller { overflow-x: auto; overscroll-behavior-x: contain; border: 1px solid …; border-radius: …; }
.canvas   { min-width: 920px; }
.canvas svg { display: block; width: 100%; height: auto; }

@media (min-width: 1100px) { .canvas { min-width: 0; } }
```

スクロール領域には `tabIndex={0}` と `role="group"` ＋ `aria-label="…（横にスクロールできます）"` を付け、**キーボードでもスクロールできる**ようにする。

### 6.3 Enter キーでの遷移を自前で拾う

**SVG の `<a>` は `tabindex` でフォーカスできても、Enter での遷移がブラウザによって動かない。**
コンテナで `keydown` を拾って遷移させる。

```ts
const onKeyDown = (e: KeyboardEvent) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;      // 別タブで開く操作は邪魔しない
  const href = (e.target as Element)?.closest?.('a.node-link')?.getAttribute('href');
  if (!href) return;
  e.preventDefault();
  router.push(href);
};
```

マウス操作は SVG の `<a>` がそのまま処理するので、何もしない。

### 6.4 現在位置を示す

詳細ページに図を載せるときは、そのページに対応するノードへクラスを足して常時強調する。

```ts
svg.replace(
  new RegExp(`(<a\\s[^>]*?)class="node-link"([^>]*?data-slug="${activeSlug}")`, 'g'),
  '$1class="node-link is-active"$2',
);
```

---

## 7. アクセシビリティ

| 項目 | やること |
|---|---|
| 図の説明 | `<title>` と `<desc>` を置き、`<svg aria-labelledby="…title …desc">` で結ぶ |
| リンク | すべての `<a>` に `aria-label` と `tabindex="0"` |
| フォーカス | `:focus` / `:focus-visible` で枠を `#0f62fe` ・太さ4に。`outline:none` だけにしない |
| キーボード | Enter / Space で遷移（6.3）、スクロール領域にも `tabIndex` |
| 動きの抑制 | `@media (prefers-reduced-motion: reduce)` で `transition` を切る |
| 色だけに頼らない | 線種（実線／破線）と番号（①②③）を併用する |
| 図が読めない人向け | **同じ内容をテキストのノード一覧として併置**する。`data-flow-order` 順に並べれば自動生成できる |
| 外部依存ゼロ | フォントは `system-ui` 系のみ、画像は埋め込まない。通信を遮断しても図が成立する |

---

## 8. ビルド時の自動検査

SVG を**唯一の情報源**にして、そこから JSON を生成する。手で二重管理しない。

```
public/assets/{id}-flow-ja.svg
        │  抽出スクリプト（prebuild / predev で自動実行）
        ▼
generated/diagram-nodes.json
        │
        ├─ ノード一覧（狭い画面・支援技術向け）
        ├─ 現在位置表示
        └─ リンク切れ検査
```

抽出時に落とす（＝ビルドを止める）条件:

- `<a>` に必須属性が足りない
- `data-slug` と `data-diagram` が**両方ある／両方ない**
- `href` が `/topics/{slug}` 形式でない
- `data-section` が許可値にない
- `<a>` の中に `<rect>` がない／見出しが取れない
- `data-node-id` の重複
- `data-flow-order` の重複・欠番・1未満
- `viewBox` 属性がない

さらに、図と記事・図と図の整合性を検査する:

- 図からリンクされている記事が**存在し、公開されている**か
- 図から図へのリンク先が実在し、`href` がそのページと一致するか
- SVG ファイルと図のレジストリが**1対1**で対応しているか

---

## 9. 自動テスト（3章を守り続けるため）

3章の規則は目視では守れない。**座標から検査する。** パスを水平・垂直の線分に分解し、`class="node"` の矩形と突き合わせる。

| # | 検査 | 対応する規則 |
|---|---|---|
| 1 | 向かい合う矢印が同じ直線の上に並んでいない | 3.5 |
| 2 | 矢じりがノードの箱の中で終わっていない | 3.4 |
| 3 | 流れの線がノードの箱を突き抜けていない | 3.6 |
| 4 | 矢じりの手前に軸が見えている（箱と箱が近すぎない） | 3.2 / 3.3 |

実装の要点:

```ts
// クラスの stroke-width から矢じりの長さを求める（markerUnits は既定の strokeWidth）
const head = strokeWidth * 10;              // markerWidth=10
const shaft = finalSegmentLength - head;
expect(shaft).toBeGreaterThanOrEqual(24);

// 向きが逆で、同じ直線（±3px）に 40px 以内で並んだら失敗
if (a.orientation === b.orientation && Math.abs(a.fixed - b.fixed) <= 3
    && direction(a) !== direction(b) && gap(a, b) < 40) fail();
```

許容値:

| 検査 | しきい値 | 理由 |
|---|---|---|
| 同一直線とみなす | ±3px | 意図的なずらしと区別する |
| 向かい合う矢印の近接 | 40px | これ以上離れていれば別の線に見える |
| 箱の中とみなす | 辺から 8px 内側 | 矢じりのはみ出しぶんを許容 |
| 箱を貫通とみなす | 辺から 12px 内側 | 縁をかすめる線は許す |
| 軸の最小長 | 24px | 3.2 |

**テストを書いたら、必ず「修正前の座標に戻すと失敗する」ことを確認する。** 通るだけのテストは、規則を守っている証拠にならない。

---

## 10. 新しい図を作る手順

1. **粒度を決める。** 1枚で扱う抽象度を1つに絞り、上位・下位の図との境界を決める（1.2）
2. **ブロックを置く。** 縦の間隔は**64px以上**（3.3）。横は 150px 以上空ける
3. **色を割り当てる。** 既存の分類に従う（4.4）。新しい色を足すのは新しい分類ができたときだけ
4. **矢印を引く。** 水平・垂直のみ。終点は箱の辺の手前（3.4）。行きと帰りは別の辺へ（3.5）
5. **番号を振る。** ループがあれば ①②③④（3.9）
6. **長いループに向きのしるしを置く**（3.7）
7. **副題と凡例に読む向きを書く**（3.8 / 4.5）
8. **`<a>` と `data-*` を付ける**（5章）。`data-flow-order` は連番
9. **検査を走らせる。** 抽出スクリプト → 幾何テスト → ビルド
10. **実寸で目視する。** 等倍で開き、矢じりの向き・ラベルの重なり・角と箱の距離を確認する
11. **狭い画面で確認する。** 375px 幅でページが横にあふれないこと

### チェックリスト

- [ ] `viewBox` があり、`width`/`height` と一致している
- [ ] CSS セレクタがすべて `#図のID` でスコープされている
- [ ] `marker` / `filter` / `gradient` の `id` が他の図と衝突しない
- [ ] 縦に積んだ箱の間隔がすべて 64px 以上
- [ ] すべての矢印で「軸 ≧ 24px」
- [ ] 矢じりが箱の辺にちょうど乗っている（中に刺さっていない・手前で止まっていない）
- [ ] 向きが逆の矢印が同じ直線に並んでいない
- [ ] 線が箱を貫通していない
- [ ] 300px を超えるループに向きのしるしがある
- [ ] 副題と凡例に読む向きが書いてある
- [ ] 凡例ですべての線種を説明している
- [ ] すべての `<a>` に `aria-label` と `tabindex="0"`
- [ ] `data-slug` と `data-diagram` が排他になっている
- [ ] `data-flow-order` が 1 から連番
- [ ] `<script>` と `on*` 属性が無い
- [ ] 外部フォント・外部画像を参照していない

---

## 11. 他サイトへ持ち出すとき

### そのまま使えるもの（このリポジトリに依存しない）

- **3章の幾何の規則**（本体。フレームワークを問わない）
- 4章の SVG の書き方・クラス設計・色の割り当て
- 5章の `data-*` 契約
- 6章の埋め込み方（6.3 のルーター呼び出しだけ置き換える）
- 7章のアクセシビリティ
- 9章のテスト（Vitest 前提だが、SVG を文字列として読むだけなので移植は容易）

### 読み替えが必要なもの

| このリポジトリ | 意味 | 移植先での対応 |
|---|---|---|
| `public/assets/{id}-flow-ja.svg` | 図の置き場と命名 | 任意。抽出スクリプトの正規表現を合わせる |
| `data/diagrams.ts` | 図のレジストリ（階層・掲載ページ） | 図が1枚なら不要 |
| `scripts/extract-diagram-nodes.mjs` | SVG → JSON の抽出 | ノード一覧や現在位置表示が不要なら省略可 |
| `generated/diagram-nodes.json` | 抽出結果 | 同上 |
| `lib/diagram-svg.ts` | 読み込みと `<script>` 検査 | **検査は残すこと** |
| `tests/diagram-arrows.test.ts` | 幾何テスト | **最優先で移植する** |
| `data-section` の許可値 | このサイト固有の分類 | 自分の分類に差し替える |
| Next.js App Router / `router.push` | 遷移 | 使うルーターに置き換える |

### 最小構成（図1枚だけ使いたい場合）

1. 3章を守って SVG を手書きする
2. インライン展開して表示する（6.1）、狭い画面はスクロール（6.2）
3. リンクを付けるなら `tabindex` ＋ Enter の自前処理（6.3）
4. 幾何テストを1本置く（9章）

抽出スクリプト・レジストリ・ノード一覧は、**図が増えてから**入れればよい。

---

## 付録: 最小テンプレート

```xml
<svg xmlns="http://www.w3.org/2000/svg" id="sample-flow"
     width="1680" height="460" viewBox="0 0 1680 460"
     aria-labelledby="sample-flow-title sample-flow-desc">
  <title id="sample-flow-title">サンプルの流れ</title>
  <desc id="sample-flow-desc">AからCへ進み、Cから先頭へ戻ることを示す図。</desc>

  <defs>
    <linearGradient id="sample-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fbfcfe"/><stop offset="1" stop-color="#eff2f7"/>
    </linearGradient>
    <filter id="sample-shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#213555" flood-opacity=".13"/>
    </filter>
    <marker id="sample-arrow" viewBox="0 0 10 10" refX="8" refY="5"
            markerWidth="10" markerHeight="10" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="#52647c"/>
    </marker>
    <style>
      #sample-flow .title{font:700 38px system-ui,sans-serif;fill:#14243c}
      #sample-flow .subtitle{font:500 17px system-ui,sans-serif;fill:#52647c}
      #sample-flow .node-title{font:700 17px system-ui,sans-serif;fill:#172840;text-anchor:middle}
      #sample-flow .node-sub{font:500 13px system-ui,sans-serif;fill:#52647c;text-anchor:middle}
      #sample-flow .small{font:600 13px system-ui,sans-serif;fill:#52647c}
      #sample-flow .step{font:700 14px system-ui,sans-serif}
      #sample-flow .arrow{fill:none;stroke:#52647c;stroke-width:2.5;marker-end:url(#sample-arrow)}
      #sample-flow .loop{fill:none;stroke:#0f766e;stroke-width:3;stroke-dasharray:9 6;marker-end:url(#sample-arrow)}
      #sample-flow .loop-tick{fill:none;stroke:#0f766e;stroke-width:3;marker-end:url(#sample-arrow)}
      #sample-flow .node{filter:url(#sample-shadow);stroke-width:2;transition:stroke .15s,stroke-width .15s}
      #sample-flow .node-link{cursor:pointer}
      #sample-flow .node-link:hover .node,
      #sample-flow .node-link:focus .node,
      #sample-flow .node-link:focus-visible .node{stroke:#0f62fe;stroke-width:4}
      #sample-flow .node-link:focus{outline:none}
      @media (prefers-reduced-motion: reduce){ #sample-flow .node{transition:none} }
    </style>
  </defs>

  <rect width="1680" height="460" fill="url(#sample-bg)"/>
  <text class="title" x="70" y="62">サンプルの流れ</text>
  <text class="subtitle" x="70" y="94">左から右へ進み、破線で先頭へ戻ります</text>

  <!-- ブロック。横は 150px 以上空ける -->
  <a class="node-link" href="/topics/a" aria-label="Aの詳細" tabindex="0"
     data-node-id="sample-a" data-slug="a" data-section="data" data-flow-order="1">
    <rect class="node" x="140" y="250" width="300" height="84" rx="16" fill="#e4f2f0" stroke="#68b3aa"/>
    <text class="node-title" x="290" y="285">A</text>
    <text class="node-sub"   x="290" y="308">はじめ</text>
  </a>
  <a class="node-link" href="/topics/b" aria-label="Bの詳細" tabindex="0"
     data-node-id="sample-b" data-slug="b" data-section="common" data-flow-order="2">
    <rect class="node" x="620" y="250" width="300" height="84" rx="16" fill="#dceefb" stroke="#1665a8"/>
    <text class="node-title" x="770" y="285">B</text>
    <text class="node-sub"   x="770" y="308">まんなか</text>
  </a>
  <a class="node-link" href="/topics/c" aria-label="Cの詳細" tabindex="0"
     data-node-id="sample-c" data-slug="c" data-section="control" data-flow-order="3">
    <rect class="node" x="1100" y="250" width="300" height="84" rx="16" fill="#e4f2f0" stroke="#68b3aa"/>
    <text class="node-title" x="1250" y="285">C</text>
    <text class="node-sub"   x="1250" y="308">おわり</text>
  </a>

  <!-- 矢印。終点は箱の辺の 6px 手前（stroke-width 2.5 → はみ出し 5px） -->
  <path class="arrow" d="M446 292 H615"/>   <!-- 169px − 矢じり25px = 軸144px、先端は箱の辺 x=620 -->
  <path class="arrow" d="M926 292 H1095"/>
  <text class="small step" x="470" y="280" fill="#52647c">① 渡す</text>
  <text class="small step" x="950" y="280" fill="#52647c">② 渡す</text>

  <!-- 戻りループ。行き（y=292）とは別の辺（上辺）へ入れる -->
  <path class="loop" d="M1250 250 V170 H290 V244"/>  <!-- 最終区間 74px − 矢じり 30px = 軸 44px -->
  <path class="loop-tick" d="M790 170 H770"/>
  <text class="small step" x="620" y="156" fill="#0f766e">③ 先頭へ戻る</text>

  <!-- 凡例 -->
  <rect x="70" y="400" width="1540" height="26" rx="10" fill="#e6edf6"/>
  <text class="small" x="90" y="418">実線＝処理の流れ（矢じりの向きに進みます）</text>
  <text class="small" x="420" y="418" fill="#0f766e">緑の破線＝先頭へ戻るループ</text>
  <text class="small" x="680" y="418">矢印は ①→②→③ の順に進みます　／　ブロックはクリックすると詳細へ移動します。</text>
</svg>
```
