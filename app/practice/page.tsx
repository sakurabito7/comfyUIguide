import type { Metadata } from 'next';
import Link from 'next/link';

import { AppShell } from '@/components/layout/AppShell';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { Callout } from '@/components/mdx/Callout';
import { PracticeClient } from '@/components/Practice/PracticeClient';

import styles from './page.module.css';

export const metadata: Metadata = {
  title: '接続練習',
  description:
    'ブラウザの中でノードをつなぎ、型が合うかどうか・どの順で実行されるか・API 形式の JSON がどうなるかを確かめる練習ページです。',
};

export default function PracticePage() {
  return (
    <AppShell wide>
      <Breadcrumbs items={[{ label: 'ホーム', href: '/' }, { label: '接続練習' }]} />

      <header className={styles.header}>
        <h1 className={styles.title}>接続練習</h1>
        <p className={styles.lead}>
          ノードを置いて線をつなぎ、<strong>型が合うか</strong>・<strong>どの順で実行されるか</strong>・
          <strong>API 形式の JSON がどうなるか</strong>を確かめます。
          型が合わない線を引こうとすると、つなげない理由と次の一手を表示します。
          型の色と意味は <Link href="/types">データ型の一覧</Link>、実行のしくみは{' '}
          <Link href="/engine">ComfyUI の仕組み</Link> を見てください。
        </p>
      </header>

      <Callout kind="note" title="このページでできること・できないこと">
        <p>
          画像は作りません。ブラウザの中だけで動き、外部との通信もありません。
          ノードは基本ワークフローと 4 つの課題に必要なものだけで、ウィジェットも一部だけです。
          ComfyUI 本体と同じなのは「同じ型どうしでしかつなげない」「入力には線を 1 本だけ」
          「出力ノードから逆にたどって実行する」「輪は作れない」という規則です。
          本体の検証はこのほかに、値の範囲やファイルの有無なども確かめます。
        </p>
        <p>
          キャンバスでは、ComfyUI と同じように箱をドラッグして自由に並べ、出力の丸から入力の丸へドラッグして線をつなげます。
          何も無いところをドラッグすると画面が動き、「全体を表示」や Ctrl＋ホイールで縮小・拡大もできます。
          箱の位置はこのページを開いている間だけ保たれます（JSON には入りません）。
          キーボードや読み上げを使う場合は、キャンバスの下のノード一覧で同じ操作ができます。
        </p>
      </Callout>

      <PracticeClient />
    </AppShell>
  );
}
