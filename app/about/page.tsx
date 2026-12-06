import type { Metadata } from 'next';
import Link from 'next/link';

import { AppShell } from '@/components/layout/AppShell';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { ExampleSettings } from '@/components/Example/ExampleSettings';
import { VersionNote } from '@/components/mdx/Callout';

export const metadata: Metadata = {
  title: 'このサイトについて',
  description: '対象読者・対象バージョン・用語の表記・共通作例について。',
};

export default function AboutPage() {
  return (
    <AppShell>
      <Breadcrumbs items={[{ label: 'ホーム', href: '/' }, { label: 'このサイトについて' }]} />
      <article className="prose">
        <h1>このサイトについて</h1>

        <h2>対象読者</h2>
        <p>
          ComfyUI を一度は起動し、既定のワークフローで画像を出したことがある人を想定しています。
          「人のワークフローを読み込めば動くが、自分では組み替えられない」状態から、
          ノードの役割とデータ型を手がかりに自分で組めるようになることを目指します。
        </p>

        <h2>読み方</h2>
        <p>
          各解説ページは 3 段階に分かれています。<strong>Level 1 概要</strong>と
          <strong>Level 2 使い方</strong>だけで、組み合わせに必要なことは分かるように書いています。
          <strong>Level 3 中身</strong>は、データの形・API 形式の JSON・カスタムノードとしての定義など、
          自動化や自作ノードに進みたい人向けです。
        </p>

        <h2>対象バージョン</h2>
        <VersionNote />
        <p>
          説明は SDXL を基準にしています。SD1.5・SD3.5・Flux・動画モデルとの違いは、
          応用カテゴリの「モデル系統ごとの違い」でまとめて扱います。
        </p>

        <h2>用語の表記</h2>
        <ul>
          <li>
            ノードは画面に出る表示名（例: <code>Load Checkpoint</code>）で書き、
            必要に応じて内部名（例: <code>CheckpointLoaderSimple</code>）を併記します。
          </li>
          <li>
            データ型は ComfyUI 内部の綴りのまま大文字で書きます（例: <code>LATENT</code>）。
            一覧は <Link href="/types">データ型の一覧</Link> にあります。
          </li>
          <li>
            「ソケット」はノードの左右の丸、「リンク」はソケットどうしをつなぐ線、
            「ウィジェット」はノードの中で値を直接入れる欄のことです。
          </li>
        </ul>

        <h2>共通作例</h2>
        <p>
          比べやすいように、すべてのページで同じ設定を使います。
          ページによっては、この中の 1 つの値だけを変えたときの違いを説明します。
        </p>
        <ExampleSettings />
      </article>
    </AppShell>
  );
}
