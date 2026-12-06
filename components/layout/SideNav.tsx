import Link from 'next/link';
import { getNavigation } from '@/lib/content';
import { SECTION_CATEGORY, SECTION_LABELS } from '@/lib/schema';
import { CollapsiblePanel } from './CollapsiblePanel';
import styles from './SideNav.module.css';

/**
 * 左サイドのカテゴリナビゲーション。
 * 記事の Front Matter（category / section / order）から自動生成されるため、
 * MDX を1本追加するだけでここに現れる。
 */
export function SideNav({ activeSlug }: { activeSlug?: string }) {
  const groups = getNavigation();

  return (
    <CollapsiblePanel label="カテゴリから探す" side="nav">
      <nav className={styles.nav} aria-label="カテゴリナビゲーション">
        <Link
          href="/"
          className={`${styles.overview} ${activeSlug ? '' : styles.active}`}
        >
          全体の地図から見る
        </Link>
        {groups.map((group) => (
          <section key={group.category} className={styles.group}>
            <h2 className={styles.categoryTitle}>{group.categoryLabel}</h2>
            {group.sections.map(({ section, topics }) => (
              <div key={section} className={styles.section}>
                <h3
                  className={styles.sectionTitle}
                  data-category={SECTION_CATEGORY[section]}
                >
                  {SECTION_LABELS[section]}
                </h3>
                <ul className={styles.list}>
                  {topics.map((topic) => (
                    <li key={topic.slug}>
                      <Link
                        href={`/topics/${topic.slug}`}
                        className={
                          topic.slug === activeSlug
                            ? `${styles.link} ${styles.active}`
                            : styles.link
                        }
                        aria-current={topic.slug === activeSlug ? 'page' : undefined}
                      >
                        <span className={styles.linkTitle}>{topic.title}</span>
                        {topic.englishTitle !== topic.title ? (
                          <span className={styles.linkEn}>{topic.englishTitle}</span>
                        ) : null}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        ))}
      </nav>
    </CollapsiblePanel>
  );
}
