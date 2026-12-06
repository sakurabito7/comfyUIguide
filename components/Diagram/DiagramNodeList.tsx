import Link from 'next/link';
import { groupNodesBySection } from '@/lib/diagram';
import { SECTION_CATEGORY, SECTION_LABELS } from '@/lib/schema';
import styles from './DiagramNodeList.module.css';

/**
 * 図と同じノードを、処理順のリストとして並べたもの。
 *
 * 目的は2つ。
 *   1. 「入口から順番に学ぶ」導線
 *   2. 図を拡大表示できない環境（狭い画面・支援技術）でも全リンクへ到達できるようにする
 *
 * データは図のSVGから抽出した generated/diagram-nodes.json なので、
 * 図にノードを足すとこの一覧にも自動で並ぶ。
 */
export function DiagramNodeList({
  diagramId,
  activeSlug,
}: {
  diagramId: string;
  activeSlug?: string;
}) {
  const groups = groupNodesBySection(diagramId);

  return (
    <div className={styles.wrapper}>
      {groups.map(({ section, nodes }) => (
        <section key={section} className={styles.group} data-category={SECTION_CATEGORY[section]}>
          <h3 className={styles.groupTitle}>
            <span className="section-badge" data-category={SECTION_CATEGORY[section]}>
              {SECTION_LABELS[section]}
            </span>
          </h3>
          <ol className={styles.list}>
            {nodes.map((node) => {
              const isActive = node.slug !== null && node.slug === activeSlug;
              return (
                <li key={node.nodeId}>
                  <Link
                    href={node.href}
                    className={isActive ? `${styles.item} ${styles.active}` : styles.item}
                    aria-current={isActive ? 'true' : undefined}
                  >
                    <span className={styles.step} aria-hidden="true">
                      {node.flowOrder}
                    </span>
                    <span className={styles.body}>
                      <span className={styles.title}>
                        {node.title}
                        {node.kind === 'diagram' ? (
                          <span className={styles.drillDown}>図を開く</span>
                        ) : null}
                      </span>
                      <span className={styles.subtitle}>{node.subtitle}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
