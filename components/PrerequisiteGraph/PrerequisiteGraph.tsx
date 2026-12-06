import Link from 'next/link';
import type { TopicSummary } from '@/lib/content';
import styles from './PrerequisiteGraph.module.css';

/**
 * 前提知識 → このページ → このページを前提にする記事、の関係図。
 * Front Matter の prerequisites を逆引きして作るため、記事を足すと自動で枝が増える。
 */
export function PrerequisiteGraph({
  current,
  prerequisites,
  dependents,
}: {
  current: { slug: string; title: string };
  prerequisites: TopicSummary[];
  dependents: TopicSummary[];
}) {
  if (prerequisites.length === 0 && dependents.length === 0) return null;

  return (
    <div className={styles.graph}>
      <div className={styles.column}>
        <p className={styles.columnTitle}>前提となる知識</p>
        {prerequisites.length === 0 ? (
          <p className={styles.empty}>なし</p>
        ) : (
          prerequisites.map((topic) => (
            <Link key={topic.slug} href={`/topics/${topic.slug}`} className={styles.node}>
              {topic.title}
            </Link>
          ))
        )}
      </div>

      <div className={styles.connector} aria-hidden="true">
        →
      </div>

      <div className={styles.column}>
        <p className={styles.columnTitle}>このページ</p>
        <span className={`${styles.node} ${styles.current}`}>{current.title}</span>
      </div>

      <div className={styles.connector} aria-hidden="true">
        →
      </div>

      <div className={styles.column}>
        <p className={styles.columnTitle}>次に読むとよい記事</p>
        {dependents.length === 0 ? (
          <p className={styles.empty}>なし</p>
        ) : (
          dependents.map((topic) => (
            <Link key={topic.slug} href={`/topics/${topic.slug}`} className={styles.node}>
              {topic.title}
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
