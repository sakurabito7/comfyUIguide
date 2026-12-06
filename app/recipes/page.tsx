import type { Metadata } from 'next';
import { CategoryOverview } from '@/components/CategoryOverview/CategoryOverview';

export const metadata: Metadata = {
  title: '応用の地図',
  description: 'LoRA・ControlNet・img2img・インペイントなどを、KSampler へのどの入力を変えるかで分類します。',
};

export default function RecipesPage() {
  return <CategoryOverview category="recipes" />;
}
