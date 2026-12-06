import { loadDiagramSvg, markActiveNode } from '@/lib/diagram-svg';
import { getDiagramOrThrow } from '@/lib/diagram';
import { getDiagramMeta } from '@/data/diagrams';
import { DiagramKeyboardSupport } from './DiagramKeyboardSupport';
import styles from './InlineDiagram.module.css';

/**
 * 図をインライン SVG として描画する。
 *
 * <img> では SVG 内のリンクが機能せず、<object> では入れ子の閲覧コンテキスト内で
 * 遷移してしまう（サイト全体が図の中に表示される）。そのためインライン展開する。
 * 読み込みと安全性の検査は lib/diagram-svg.ts が行う。
 */
export function InlineDiagram({
  diagramId,
  activeSlug,
  caption,
}: {
  /** 表示する図のID（public/assets/{diagramId}-flow-ja.svg） */
  diagramId: string;
  /** 詳細ページから渡すと、その記事に対応するノードが強調される */
  activeSlug?: string;
  caption?: React.ReactNode;
}) {
  // 図が存在するか（＝抽出済みか）をビルド時に確かめる
  getDiagramOrThrow(diagramId);
  const meta = getDiagramMeta(diagramId);
  const svg = markActiveNode(loadDiagramSvg(diagramId), activeSlug);
  const containerId = `${diagramId}-flow-container`;

  return (
    <figure className={styles.figure}>
      <DiagramKeyboardSupport containerId={containerId} />
      <div
        className={styles.scroller}
        tabIndex={0}
        role="group"
        aria-label={`${meta?.title ?? '図'}（横にスクロールできます）`}
      >
        <div
          id={containerId}
          className={styles.canvas}
          // 自前の静的SVGのみを挿入する（loadDiagramSvg で検査済み）
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      </div>
      {caption ? <figcaption className={styles.caption}>{caption}</figcaption> : null}
    </figure>
  );
}
