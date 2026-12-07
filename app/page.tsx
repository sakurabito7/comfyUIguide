import Link from 'next/link';

import { AppShell } from '@/components/layout/AppShell';
import { InlineDiagram } from '@/components/Diagram/InlineDiagram';
import { DiagramNodeList } from '@/components/Diagram/DiagramNodeList';
import { Callout } from '@/components/mdx/Callout';
import { Socket } from '@/components/SocketType/SocketType';
import { CATEGORY_INFO } from '@/data/categories';
import { getDiagramMeta } from '@/data/diagrams';
import { getPublishedTopics } from '@/lib/content';
import { CATEGORY_ORDER, CATEGORY_PAGES, type Category } from '@/lib/schema';

import styles from './page.module.css';

/** KSampler に集まる3つの入力。全体の地図（図）と同じ内容を文字でも示す */
const INPUTS = [
  {
    type: 'MODEL',
    question: '何で描くか',
    from: 'Load Checkpoint が読み込んだ拡散モデル',
    changes: 'LoRA を挟む、モデル系統（SDXL・Flux など）を変える',
  },
  {
    type: 'CONDITIONING',
    question: '何を描くか',
    from: 'CLIP Text Encode がプロンプトを数値にしたもの',
    changes: 'ControlNet で構図を縛る、プロンプトを領域ごとに分ける',
  },
  {
    type: 'LATENT',
    question: 'どこから描くか',
    from: 'Empty Latent Image が用意した白紙の潜在画像',
    changes: '元画像から始める（img2img）、一部だけ描き直す（インペイント）',
  },
] as const;

export default function HomePage() {
  const topics = getPublishedTopics();
  const totalMinutes = topics.reduce((sum, topic) => sum + topic.estimatedMinutes, 0);
  const countByCategory = (category: Category) =>
    topics.filter((topic) => topic.category === category).length;
  const overview = getDiagramMeta('comfy');

  return (
    <AppShell wide>
      <section className={styles.hero}>
        <p className={styles.kicker}>ComfyUI を使う人のための学習サイト</p>
        <h1 className={styles.title}>ノードの組み合わせを、仕組みから理解する</h1>
        <p className={styles.lead}>
          ComfyUI のノードは数百種類ありますが、画像を作る中心はいつも同じです。
          ノードをつなぐ線の<strong>データ型</strong>と、
          <strong>KSampler が何を受け取っているか</strong>が分かれば、
          初めて見るワークフローも読めるようになり、自分で組み替えられるようになります。
        </p>
        <p className={styles.claim}>
          txt2img・img2img・インペイント・LoRA・ControlNet は、どれも同じ KSampler を使っています。
          違うのは、KSampler に渡す <Socket type="MODEL" />・<Socket type="CONDITIONING" />・
          <Socket type="LATENT" /> の<strong>作り方だけ</strong>です。
        </p>
        <div className={styles.actions}>
          <Link href="/basics" className={styles.primary}>
            基本ワークフローから始める
          </Link>
          <Link href="/types" className={styles.secondary}>
            データ型の一覧を見る
          </Link>
          <Link href="/practice" className={styles.secondary}>
            接続練習で試す
          </Link>
        </div>
        <p className={styles.stats}>
          公開記事 {topics.length} 本 / 推定学習時間 合計 約 {totalMinutes} 分
        </p>
      </section>

      {overview ? (
        <section className={styles.diagramSection} aria-labelledby="overview-heading">
          <h2 id="overview-heading" className={styles.sectionTitle}>
            全体の地図
          </h2>
          <InlineDiagram
            diagramId="comfy"
            caption="色の付いた帯をクリックすると、それぞれの図へ降りられます。ブロックをクリックすると解説ページへ進みます。"
          />
        </section>
      ) : null}

      <section className={styles.section} aria-labelledby="inputs-heading">
        <h2 id="inputs-heading" className={styles.sectionTitle}>
          KSampler に集まる 3 つの入力
        </h2>
        <p className={styles.sectionLead}>
          応用テクニックは、この 3 つのどれかを作り替えるものです。
          新しいノードに出会ったら、まず「どの入力を変えるノードか」を考えると置き場所が分かります。
        </p>
        <ul className={styles.inputs}>
          {INPUTS.map((input) => (
            <li key={input.type} className={styles.input}>
              <Socket type={input.type} />
              <p className={styles.inputQuestion}>{input.question}</p>
              <p className={styles.inputExamples}>
                基本: {input.from}
                <br />
                応用: {input.changes}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <Callout kind="note" title="このサイトの構成">
        <p>
          図は入れ子になっています。いちばん上の<strong>全体の地図</strong>から、
          <strong>基本ワークフロー</strong>・<strong>仕組み</strong>・<strong>応用の地図</strong>へ、
          さらに KSampler から<strong>KSampler の中身</strong>へ降ります。
          どの図のブロックも、クリックすれば入力・出力・ウィジェットまで説明した解説ページに着きます。
          ワークフローやモデルを手に入れる手順は、図とは別に<strong>外部サイト</strong>のページにまとめています。
        </p>
      </Callout>

      <section className={styles.section} aria-labelledby="categories-heading">
        <h2 id="categories-heading" className={styles.sectionTitle}>
          5 つの入口
        </h2>
        <ul className={styles.diagramCards}>
          {CATEGORY_ORDER.map((category) => {
            const info = CATEGORY_INFO[category];
            const count = countByCategory(category);
            return (
              <li key={category}>
                <Link
                  href={CATEGORY_PAGES[category]}
                  className={styles.diagramCard}
                  data-category={category}
                >
                  <span className={styles.cardLevel}>{info.question}</span>
                  <span className={styles.cardTitle}>{info.title}</span>
                  <span className={styles.cardDescription}>{info.lead}</span>
                  <span className={styles.cardCount}>
                    公開 {count} 本 / 予定 {info.plannedCount} 本
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {overview ? (
        <section className={styles.section} aria-labelledby="order-heading">
          <h2 id="order-heading" className={styles.sectionTitle}>
            全体の地図のブロック一覧
          </h2>
          <p className={styles.sectionLead}>
            上の図と同じ内容を、文字の一覧としても用意しています。
            図を拡大できない環境でも、すべてのリンクへ到達できます。
          </p>
          <DiagramNodeList diagramId="comfy" />
        </section>
      ) : null}
    </AppShell>
  );
}
