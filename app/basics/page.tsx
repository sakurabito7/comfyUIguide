import type { Metadata } from 'next';
import { CategoryOverview } from '@/components/CategoryOverview/CategoryOverview';

export const metadata: Metadata = {
  title: '基本ワークフロー（txt2img）',
  description: 'ComfyUI の既定ワークフローの 7 ノードを、左から順にたどります。',
};

export default function BasicsPage() {
  return <CategoryOverview category="basics" />;
}
