import Link from 'next/link';
import type { TopicSummary } from '@/lib/content';
import { SECTION_LABELS } from '@/lib/schema';
import styles from './RelatedTopics.module.css';

/** 関連記事のカード一覧。Front Matter の related から自動生成する */
export function RelatedTopics({ topics }: { topics: TopicSummary[] }) {
  if (topics.length === 0) return null;

  return (
    <ul className={styles.list}>
      {topics.map((topic) => (
        <li key={topic.slug}>
          <Link href={`/topics/${topic.slug}`} className={styles.card}>
            <span className="section-badge" data-category={topic.category}>
              {SECTION_LABELS[topic.section]}
            </span>
            <span className={styles.title}>{topic.title}</span>
            {topic.englishTitle !== topic.title ? (
              <span className={styles.english}>{topic.englishTitle}</span>
            ) : null}
            <span className={styles.summary}>{topic.summary}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
