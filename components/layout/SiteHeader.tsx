import Link from 'next/link';
import styles from './SiteHeader.module.css';

export function SiteHeader() {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" className={styles.brand}>
          <span className={styles.brandMark} aria-hidden="true">
            C
          </span>
          <span className={styles.brandText}>
            <strong>ComfyUI 仕組みガイド</strong>
            <small>ノードの組み合わせを、図とデータ型で理解する</small>
          </span>
        </Link>
        <nav className={styles.nav} aria-label="サイト内メニュー">
          <Link href="/basics">基本</Link>
          <Link href="/engine">仕組み</Link>
          <Link href="/sampling">サンプリング</Link>
          <Link href="/recipes">応用</Link>
          <Link href="/families">系統別ワークフロー</Link>
          <Link href="/external">外部サイト</Link>
          <Link href="/types">データ型</Link>
          <Link href="/practice">接続練習</Link>
          <Link href="/topics">記事一覧・検索</Link>
        </nav>
      </div>
    </header>
  );
}
