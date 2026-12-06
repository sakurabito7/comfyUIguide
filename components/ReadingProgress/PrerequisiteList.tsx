'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { TopicSummary } from '@/lib/content';
import { loadReadSlugs } from './readingProgress';
import styles from './PrerequisiteList.module.css';

/**
 * 前提知識の一覧。未読の前提ページには「未読」バッジを出す。
 * JavaScript が無効でもリンクは機能し、バッジだけが出ない。
 */
export function PrerequisiteList({
  topics,
  emptyMessage = '前提知識はありません。このページから読み始められます。',
}: {
  topics: TopicSummary[];
  emptyMessage?: string;
}) {
  const [read, setRead] = useState<Set<string> | null>(null);

  useEffect(() => {
    setRead(loadReadSlugs());
  }, []);

  if (topics.length === 0) {
    return <p className={styles.empty}>{emptyMessage}</p>;
  }

  return (
    <ul className={styles.list}>
      {topics.map((topic) => {
        const isUnread = read !== null && !read.has(topic.slug);
        return (
          <li key={topic.slug}>
            <Link href={`/topics/${topic.slug}`} className={styles.item}>
              <span className={styles.title}>
                {topic.title}
                {topic.englishTitle !== topic.title ? <span className={styles.en}>{topic.englishTitle}</span> : null}
              </span>
              {isUnread ? <span className={styles.unread}>未読</span> : null}
              {read !== null && read.has(topic.slug) ? (
                <span className={styles.done} aria-label="既読">
                  ✓
                </span>
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
