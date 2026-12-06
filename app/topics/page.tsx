import type { Metadata } from 'next';

import { AppShell } from '@/components/layout/AppShell';
import { SideNav } from '@/components/layout/SideNav';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { TopicExplorer } from '@/components/TopicExplorer/TopicExplorer';
import { getSearchDocuments } from '@/lib/content';

export const metadata: Metadata = {
  title: '記事一覧・検索',
  description: 'カテゴリ・区分・難易度・記事の種類で記事を絞り込み、キーワードで検索できます。',
};

export default function TopicsIndexPage() {
  const documents = getSearchDocuments();

  return (
    <AppShell nav={<SideNav />} wide>
      <Breadcrumbs items={[{ label: 'ホーム', href: '/' }, { label: '記事一覧・検索' }]} />
      <h1>記事一覧・検索</h1>
      <p>
        日本語名・英語名・ノードの内部名・別名・タグから検索できます。
        カテゴリ、区分、難易度、記事の種類（概念・ノード・ワークフロー）で絞り込めます。
      </p>
      <TopicExplorer documents={documents} />
    </AppShell>
  );
}
