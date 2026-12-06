import styles from './Level.module.css';

/**
 * 深掘り3段階の表示（要件6.6）。
 *   Level 1 概要        … 初期表示
 *   Level 2 使い方      … 初期表示
 *   Level 3 中身        … 折りたたみ（#level-3 で直接リンクすると自動で開く）
 *
 * 記事側は <Level n={1}> … </Level> のように本文を包むだけでよい。
 */

export const LEVEL_META = {
  1: { id: 'level-1', label: 'Level 1', title: '概要', hint: '何をするか・どこに置くか' },
  2: { id: 'level-2', label: 'Level 2', title: '使い方', hint: '入出力・ウィジェット・よくある誤解' },
  3: { id: 'level-3', label: 'Level 3', title: '中身', hint: 'データの形・API形式・カスタムノード' },
} as const;

export type LevelNumber = keyof typeof LEVEL_META;

export function Level({
  n,
  children,
}: {
  n: LevelNumber;
  children: React.ReactNode;
}) {
  const meta = LEVEL_META[n];

  if (n === 3) {
    return (
      <details id={meta.id} className={styles.details} data-level={n}>
        <summary className={styles.summary}>
          <span className={styles.badge} data-level={n}>
            {meta.label}
          </span>
          <span className={styles.summaryTitle}>{meta.title}</span>
          <span className={styles.hint}>{meta.hint}</span>
        </summary>
        <div className={styles.body}>{children}</div>
      </details>
    );
  }

  return (
    <section id={meta.id} className={styles.section} data-level={n}>
      <p className={styles.header}>
        <span className={styles.badge} data-level={n}>
          {meta.label}
        </span>
        <span className={styles.sectionTitle}>{meta.title}</span>
        <span className={styles.hint}>{meta.hint}</span>
      </p>
      <div className={styles.body}>{children}</div>
    </section>
  );
}

/** ページ上部に置くレベルへのジャンプリンク */
export function LevelNav() {
  return (
    <nav className={styles.nav} aria-label="深掘りレベル">
      {([1, 2, 3] as const).map((key) => {
        const meta = LEVEL_META[key];
        return (
          <a key={meta.id} href={`#${meta.id}`} className={styles.navLink} data-level={key}>
            <strong>{meta.label}</strong>
            <span>{meta.title}</span>
          </a>
        );
      })}
    </nav>
  );
}
