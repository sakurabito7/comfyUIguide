import type { Metadata, Viewport } from 'next';
import './globals.css';
import './content.css';
import 'katex/dist/katex.min.css';
import Link from 'next/link';
import { SiteHeader } from '@/components/layout/SiteHeader';

export const metadata: Metadata = {
  title: {
    default: 'ComfyUI 仕組みガイド',
    template: '%s | ComfyUI 仕組みガイド',
  },
  description:
    'ComfyUI のノードとデータ型の仕組みを、図と共通作例で解説する学習サイト。どのワークフローも同じ KSampler を使い、違うのは入力の作り方だけ、という見方から応用まで。',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja" data-scroll-behavior="smooth">
      <body>
        <a className="skip-link" href="#content">
          本文へスキップ
        </a>
        <SiteHeader />
        {children}
        <footer className="site-footer">
          <p>
            ComfyUI を使う人のための非公式の学習用資料です。説明は 2026 年 12 月時点の ComfyUI 本体に基づきます。
            図中の数値は、断りのない限り説明用の目安です。
          </p>
          <p>
            <Link href="/about">このサイトについて（対象読者・対象バージョン・用語）</Link>
          </p>
        </footer>
      </body>
    </html>
  );
}
