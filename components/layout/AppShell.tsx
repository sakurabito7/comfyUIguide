import styles from './AppShell.module.css';

/**
 * 3カラムの共通シェル。grid-template-areas で段階的に組み替える。
 *   PC (>=1400px)      : 左ナビ / 本文 / 右目次
 *   中間 (1100-1399px) : 左ナビ / （目次は本文の上）
 *   スマホ (<1100px)   : 1カラム。左右とも折りたたみ表示になる
 */
export function AppShell({
  nav,
  toc,
  children,
  wide = false,
}: {
  nav?: React.ReactNode;
  toc?: React.ReactNode;
  children: React.ReactNode;
  /** 全体図ページのように本文幅を広く取る場合に true */
  wide?: boolean;
}) {
  return (
    <div
      className={[styles.shell, wide ? styles.wide : '', nav ? '' : styles.noNav]
        .filter(Boolean)
        .join(' ')}
    >
      {nav ? <aside className={styles.left}>{nav}</aside> : null}
      {toc ? <aside className={styles.right}>{toc}</aside> : null}
      <main id="content" className={styles.content}>
        {children}
      </main>
    </div>
  );
}
