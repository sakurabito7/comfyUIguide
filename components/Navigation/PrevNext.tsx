import Link from 'next/link';
import type { TopicSummary } from '@/lib/content';
import { CATEGORY_LABELS, CATEGORY_PAGES, type Category } from '@/lib/schema';
import styles from './PrevNext.module.css';

/** 「前へ / カテゴリの一覧へ / 次へ」のページ送り */
export function PrevNext({
  previous,
  next,
  category,
}: {
  previous: TopicSummary | null;
  next: TopicSummary | null;
  category: Category;
}) {
  return (
    <nav className={styles.nav} aria-label="記事の移動">
      {previous ? (
        <Link href={`/topics/${previous.slug}`} className={styles.link} data-dir="prev">
          <span className={styles.label}>← 前へ</span>
          <span className={styles.title}>{previous.title}</span>
        </Link>
      ) : (
        <span className={styles.placeholder} />
      )}

      <Link href={CATEGORY_PAGES[category]} className={styles.overview}>
        {CATEGORY_LABELS[category]}の一覧へ
      </Link>

      {next ? (
        <Link href={`/topics/${next.slug}`} className={styles.link} data-dir="next">
          <span className={styles.label}>次へ →</span>
          <span className={styles.title}>{next.title}</span>
        </Link>
      ) : (
        <span className={styles.placeholder} />
      )}
    </nav>
  );
}
