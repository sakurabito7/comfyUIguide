import type { Metadata } from 'next';
import Link from 'next/link';
import { CategoryOverview } from '@/components/CategoryOverview/CategoryOverview';
import { getDiagramMeta } from '@/data/diagrams';
import { RECIPE_GROUPS } from '@/data/recipe-groups';

export const metadata: Metadata = {
  title: '応用の地図',
  description: 'LoRA・ControlNet・img2img・インペイントなどを、KSampler へのどの入力を変えるかで分類します。',
};

export default function RecipesPage() {
  return (
    <CategoryOverview category="recipes">
      <section aria-labelledby="workflows-heading">
        <h2 id="workflows-heading">枠ごとのワークフロー図</h2>
        <p>
          地図の各枠を、テクニックごとの具体的なワークフローに分けた図です。
          基本ワークフローのどこにノードを挟むかを、ソケットと線の色まで描いています。
        </p>
        <ul>
          {RECIPE_GROUPS.map((group) => (
            <li key={group.slug}>
              <Link href={`/recipes/${group.slug}`}>{group.title}</Link>
              ：{group.diagrams.map((entry) => getDiagramMeta(entry.diagramId)?.title).join('、')}
            </li>
          ))}
        </ul>
      </section>
    </CategoryOverview>
  );
}
