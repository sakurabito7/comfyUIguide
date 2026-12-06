'use client';

import { useCallback, useRef, useState } from 'react';
import styles from './CodeBlock.module.css';

/**
 * コードブロックにコピーボタンを付ける。
 * MDX の <pre> をこのコンポーネントへ差し替えて使うため、
 * 記事側は通常のコードフェンスを書くだけでコピーできるようになる。
 */
export function CodeBlock(props: React.ComponentPropsWithoutRef<'pre'>) {
  const { children, className, ...rest } = props;
  const preRef = useRef<HTMLPreElement>(null);
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');

  const copy = useCallback(async () => {
    const text = preRef.current?.textContent ?? '';

    /**
     * 非セキュアコンテキスト、権限拒否、古いブラウザなど
     * Clipboard API が使えない場合のための代替手段。
     */
    const copyByExecCommand = (): boolean => {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.top = '0';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch {
        ok = false;
      }
      document.body.removeChild(area);
      return ok;
    };

    let copied = false;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch {
        copied = false;
      }
    }
    if (!copied) copied = copyByExecCommand();

    setState(copied ? 'copied' : 'failed');
    window.setTimeout(() => setState('idle'), 2000);
  }, []);

  return (
    <div className={styles.wrapper}>
      <button
        type="button"
        className={styles.button}
        onClick={copy}
        data-state={state}
        aria-label="コードをコピー"
      >
        {state === 'copied' ? 'コピーしました' : state === 'failed' ? 'コピーできません' : 'コピー'}
      </button>
      <pre {...rest} className={className} ref={preRef}>
        {children}
      </pre>
    </div>
  );
}
