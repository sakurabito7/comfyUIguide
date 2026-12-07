import type { Metadata } from 'next';
import Link from 'next/link';
import { CategoryOverview } from '@/components/CategoryOverview/CategoryOverview';

export const metadata: Metadata = {
  title: '外部サイトの使い方',
  description:
    '既存のワークフローを開いて動かす手順と、Civitai・Hugging Face からモデルや LoRA を入れる手順。',
};

/** 何を、どこで手に入れるか。記事一覧の前に置く早見表 */
const SOURCES = [
  {
    what: 'ワークフロー（まず動くもの）',
    where: 'ComfyUI のテンプレート',
    note: '必要なモデルの名前と入手先が書かれていて、足りないものを画面から取りに行ける',
    href: '/topics/use-existing-workflows',
  },
  {
    what: 'ワークフロー（作例・応用）',
    where: 'Civitai・公式ドキュメントの作例・モデルの配布ページ',
    note: 'JSON ファイルか、ワークフローが埋め込まれた PNG で配られる',
    href: '/topics/use-existing-workflows',
  },
  {
    what: 'チェックポイント・LoRA',
    where: 'Civitai',
    note: '利用者が作った画風・キャラクター向けのモデルが多い。ベースモデルをそろえる',
    href: '/topics/download-from-civitai',
  },
  {
    what: '公式のモデル（Flux・Qwen-Image・Wan など）',
    where: 'Hugging Face',
    note: '拡散モデル・テキストエンコーダー・VAE の部品に分かれていることが多い',
    href: '/topics/download-from-huggingface',
  },
] as const;

export default function ExternalPage() {
  return (
    <CategoryOverview category="external">
      <section aria-labelledby="sources-heading">
        <h2 id="sources-heading">何を、どこで手に入れるか</h2>
        <p>
          最初の 1 枚は、自分でノードを並べるより、<strong>動くワークフローを開いて</strong>
          足りないモデルを入れるほうが早く確実です。組み方は、動いたワークフローを読みながら覚えていけます。
        </p>
        <div
          className="table-scroll"
          tabIndex={0}
          role="group"
          aria-label="入手先の早見表（表。横にスクロールできます）"
        >
          <table>
            <thead>
              <tr>
                <th scope="col">手に入れるもの</th>
                <th scope="col">主な入手先</th>
                <th scope="col">特徴</th>
              </tr>
            </thead>
            <tbody>
              {SOURCES.map((source) => (
                <tr key={source.what}>
                  <th scope="row">
                    <Link href={source.href}>{source.what}</Link>
                  </th>
                  <td>{source.where}</td>
                  <td>{source.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </CategoryOverview>
  );
}
