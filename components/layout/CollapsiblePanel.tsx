'use client';

import { useId, useState } from 'react';
import styles from './CollapsiblePanel.module.css';

/**
 * 左サイドナビ・右目次の折りたたみ。
 * スマートフォン幅では開閉ボタンを表示し、PC幅では常時展開する（CSSで制御）。
 */
export function CollapsiblePanel({
  label,
  children,
  side,
}: {
  label: string;
  children: React.ReactNode;
  side: 'nav' | 'toc';
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <div className={`${styles.wrapper} ${side === 'nav' ? styles.nav : styles.toc}`}>
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <span>{label}</span>
        <span className={styles.icon} aria-hidden="true">
          {open ? '−' : '＋'}
        </span>
      </button>
      <div
        id={panelId}
        className={`${styles.panel} ${open ? styles.panelOpen : ''}`}
      >
        {children}
      </div>
    </div>
  );
}
