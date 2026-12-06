import Link from 'next/link';

import { AppShell } from '@/components/layout/AppShell';
import { SideNav } from '@/components/layout/SideNav';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { InlineDiagram } from '@/components/Diagram/InlineDiagram';
import { DiagramNodeList } from '@/components/Diagram/DiagramNodeList';
import { CATEGORY_INFO } from '@/data/categories';
import { getDiagramForCategory } from '@/data/diagrams';
import { getPendingTopics, getPublishedTopics } from '@/lib/content';
import { SECTION_LABELS, SECTION_ORDER, type Category } from '@/lib/schema';
import styles from './CategoryOverview.module.css';

/**
 * カテゴリのページ（/basics・/engine・/sampling・/recipes）の共通テンプレート。
 *
 * 図があれば図とブロック一覧を、なければ「図は準備中」と記事一覧だけを出す。
 * 図は makezu スキルで作り、data/diagrams.ts に登録した時点で自動的に表示される。
 */
export function CategoryOverview({
  category,
  children,
}: {
  category: Category;
  /** 図の下に置く、そのカテゴリ固有の説明 */
  children?: React.ReactNode;
}) {
  const info = CATEGORY_INFO[category];
  const diagram = getDiagramForCategory(category);
  const published = getPublishedTopics().filter((t) => t.category === category);
  const pending = getPendingTopics().filter((t) => t.category === category);
  // 公開済みの記事と予定の記事を、区分ごとに並べる（予定は要約の代わりに「準備中」）
  const entries = [
    ...published.map((t) => ({ slug: t.slug, title: t.title, section: t.section, summary: t.summary })),
    ...pending.map((t) => ({ slug: t.slug, title: t.title, section: t.section, summary: '' })),
  ];

  return (
    <AppShell nav={<SideNav />} wide>
      <Breadcrumbs items={[{ label: 'ホーム', href: '/' }, { label: info.title }]} />
      <h1>{info.title}</h1>
      <p className={styles.lead}>{info.lead}</p>

      {diagram ? (
        <InlineDiagram diagramId={diagram.id} caption={diagram.description} />
      ) : (
        <p className={styles.pending}>このカテゴリの図は準備中です。</p>
      )}

      {children}

      <section className={styles.section} aria-labelledby="articles-heading">
        <h2 id="articles-heading">
          {diagram ? 'ブロックの一覧（処理の順）' : '記事の一覧'}
        </h2>
        {diagram ? <DiagramNodeList diagramId={diagram.id} /> : null}
        {!diagram || pending.length > 0 ? (
          <>
            {diagram ? <h3 className={styles.groupTitle}>このカテゴリの記事（予定を含む）</h3> : null}
            {SECTION_ORDER.map((section) => {
              const items = entries.filter((entry) => entry.section === section);
              if (items.length === 0) return null;
              return (
                <div key={section} className={styles.group}>
                  <h3 className={styles.groupTitle}>{SECTION_LABELS[section]}</h3>
                  <ul className={styles.list}>
                    {items.map((entry) => (
                      <li key={entry.slug}>
                        <Link href={`/topics/${entry.slug}`}>{entry.title}</Link>
                        {entry.summary ? (
                          <span className={styles.summary}>{entry.summary}</span>
                        ) : (
                          <span className={styles.summary}>準備中</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </>
        ) : null}
      </section>
    </AppShell>
  );
}
