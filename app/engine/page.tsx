import type { Metadata } from 'next';
import { CategoryOverview } from '@/components/CategoryOverview/CategoryOverview';

export const metadata: Metadata = {
  title: 'ComfyUI の仕組み',
  description: 'ノード・リンク・データ型・キュー・実行キャッシュなど、ComfyUI の画面の裏で起きていること。',
};

export default function EnginePage() {
  return <CategoryOverview category="engine" />;
}
