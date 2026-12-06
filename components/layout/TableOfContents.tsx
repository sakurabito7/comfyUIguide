import type { TocItem } from '@/lib/toc';
import { CollapsiblePanel } from './CollapsiblePanel';
import styles from './TableOfContents.module.css';

/** 右サイドのページ内目次。MDX の見出しから自動生成する。 */
export function TableOfContents({ items }: { items: TocItem[] }) {
  if (items.length === 0) return null;

  return (
    <CollapsiblePanel label="このページの目次" side="toc">
      <nav className={styles.toc} aria-label="ページ内目次">
        <p className={styles.heading}>目次</p>
        <ul className={styles.list}>
          {items.map((item) => (
            <li
              key={item.id}
              className={item.depth === 3 ? styles.nested : undefined}
            >
              <a href={`#${item.id}`}>{item.text}</a>
            </li>
          ))}
        </ul>
      </nav>
    </CollapsiblePanel>
  );
}
