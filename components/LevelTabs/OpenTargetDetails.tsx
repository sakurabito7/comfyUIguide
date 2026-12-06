'use client';

import { useEffect } from 'react';

/**
 * URL フラグメントが折りたたみ（<details>）の中を指しているとき、自動で開いてスクロールする。
 * 例: /topics/softmax#level-3 や、Level 3 内の見出しへの直接リンク。
 *
 * ブラウザによっては閉じた <details> 内のアンカーへ移動できないため、それを補う。
 */
export function OpenTargetDetails() {
  useEffect(() => {
    const openForHash = () => {
      const hash = window.location.hash.slice(1);
      if (!hash) return;
      const target = document.getElementById(decodeURIComponent(hash));
      if (!target) return;

      let node: HTMLElement | null = target;
      while (node) {
        if (node instanceof HTMLDetailsElement) node.open = true;
        node = node.parentElement;
      }
      target.scrollIntoView({ block: 'start' });
    };

    openForHash();
    window.addEventListener('hashchange', openForHash);
    return () => window.removeEventListener('hashchange', openForHash);
  }, []);

  return null;
}
