'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/**
 * 全体図のノードをキーボードだけで開けるようにする。
 *
 * SVG の <a> は tabindex でフォーカスはできるが、HTML の <a> と違って
 * Enter キーでの遷移がブラウザ側で保証されていない（実測で遷移しないブラウザがある）。
 * そのため Enter / Space を自前で拾って遷移する。
 * マウス操作は SVG の <a> がそのまま処理するので、ここでは扱わない。
 */
export function DiagramKeyboardSupport({ containerId }: { containerId: string }) {
  const router = useRouter();

  useEffect(() => {
    const container = document.getElementById(containerId);
    if (!container) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const target = event.target as Element | null;
      const link = target?.closest?.('a.node-link');
      const href = link?.getAttribute('href');
      if (!href) return;

      event.preventDefault();
      router.push(href);
    };

    container.addEventListener('keydown', onKeyDown);
    return () => container.removeEventListener('keydown', onKeyDown);
  }, [containerId, router]);

  return null;
}
