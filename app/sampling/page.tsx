import type { Metadata } from 'next';
import { CategoryOverview } from '@/components/CategoryOverview/CategoryOverview';

export const metadata: Metadata = {
  title: 'KSampler の中身',
  description: 'seed・steps・cfg・sampler・scheduler・denoise が、ノイズ除去ループのどこに効くか。',
};

export default function SamplingPage() {
  return <CategoryOverview category="sampling" />;
}
