import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { AppShell } from '@/components/layout/AppShell';
import { SideNav } from '@/components/layout/SideNav';
import { TableOfContents } from '@/components/layout/TableOfContents';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { TopicHeader } from '@/components/TopicHeader/TopicHeader';
import { MiniLocator } from '@/components/Diagram/MiniLocator';
import { LevelNav } from '@/components/LevelTabs/Level';
import { OpenTargetDetails } from '@/components/LevelTabs/OpenTargetDetails';
import { PrerequisiteGraph } from '@/components/PrerequisiteGraph/PrerequisiteGraph';
import { RelatedTopics } from '@/components/Navigation/RelatedTopics';
import { PrevNext } from '@/components/Navigation/PrevNext';
import { MarkRead } from '@/components/ReadingProgress/MarkRead';

import {
  getAdjacentTopics,
  getDependents,
  getPendingTopic,
  getPendingTopics,
  getPrerequisites,
  getRelated,
  getTopic,
  getTopicSlugs,
} from '@/lib/content';
import { CATEGORY_LABELS, CATEGORY_PAGES, type Category } from '@/lib/schema';
import { extractToc } from '@/lib/toc';
import { renderMdx } from '@/lib/mdx';

import styles from './page.module.css';

type PageProps = { params: Promise<{ slug: string }> };

/** 詳細ページはここから静的生成される。MDX を足すだけで増える */
export function generateStaticParams() {
  // 予定だけの記事も「準備中」ページとして出力する（図のリンクを行き止まりにしない）
  return [...getTopicSlugs(), ...getPendingTopics().map((t) => t.slug)].map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const topic = getTopic(slug);
  if (!topic) {
    const pending = getPendingTopic(slug);
    return pending ? { title: `${pending.title}（準備中）`, robots: { index: false } } : {};
  }
  return {
    title: topic.englishTitle === topic.title ? topic.title : `${topic.title}（${topic.englishTitle}）`,
    description: topic.summary,
  };
}

export default async function TopicPage({ params }: PageProps) {
  const { slug } = await params;
  const topic = getTopic(slug);
  if (!topic) {
    const pending = getPendingTopic(slug);
    if (!pending) notFound();
    return <PendingTopicPage slug={slug} title={pending.title} category={pending.category} />;
  }

  const prerequisites = getPrerequisites(slug);
  const related = getRelated(slug);
  const dependents = getDependents(slug);
  const { previous, next } = getAdjacentTopics(slug);
  const toc = extractToc(topic.body);
  const content = await renderMdx(topic.body);

  return (
    <AppShell nav={<SideNav activeSlug={slug} />} toc={<TableOfContents items={toc} />}>
      <MarkRead slug={slug} />
      <OpenTargetDetails />

      <Breadcrumbs
        items={[
          { label: 'ホーム', href: '/' },
          { label: CATEGORY_LABELS[topic.category], href: CATEGORY_PAGES[topic.category] },
          { label: '記事一覧', href: '/topics' },
          { label: topic.title },
        ]}
      />

      <div className={styles.locator}>
        <MiniLocator slug={slug} title={topic.title} />
      </div>

      <TopicHeader topic={topic} prerequisites={prerequisites} />

      <div className={styles.levelNav}>
        <LevelNav />
      </div>

      <article className="prose">{content}</article>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>この記事の位置づけ</h2>
        <PrerequisiteGraph
          current={{ slug: topic.slug, title: topic.title }}
          prerequisites={prerequisites}
          dependents={dependents}
        />
      </section>

      {related.length > 0 ? (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>関連記事</h2>
          <RelatedTopics topics={related} />
        </section>
      ) : null}

      <PrevNext previous={previous} next={next} category={topic.category} />
    </AppShell>
  );
}

/** まだ書いていない予定の記事。図からのリンクの受け皿 */
function PendingTopicPage({
  slug,
  title,
  category,
}: {
  slug: string;
  title: string;
  category: Category;
}) {
  return (
    <AppShell nav={<SideNav activeSlug={slug} />}>
      <Breadcrumbs
        items={[
          { label: 'ホーム', href: '/' },
          { label: CATEGORY_LABELS[category], href: CATEGORY_PAGES[category] },
          { label: title },
        ]}
      />
      <div className={styles.locator}>
        <MiniLocator slug={slug} title={title} />
      </div>
      <h1>{title}</h1>
      <p className={styles.pending}>
        この記事は準備中です。{CATEGORY_LABELS[category]}の記事は順に公開していきます。
      </p>
      <p>
        <Link href={CATEGORY_PAGES[category]}>{CATEGORY_LABELS[category]}のページへ戻る</Link>
      </p>
    </AppShell>
  );
}
