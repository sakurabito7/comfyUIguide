import Link from "next/link";
import {
  getDiagram,
  getDiagramIdsForSlug,
  getNodesBySlug,
} from "@/lib/diagram";
import { getDiagramMeta } from "@/data/diagrams";
import { SECTION_CATEGORY, type Section } from "@/lib/schema";
import styles from "./MiniLocator.module.css";

/** 小地図での現在位置の色。区分が属するカテゴリの色を使う */
function sectionFill(section: Section): string {
  return `var(--c-${SECTION_CATEGORY[section]})`;
}

/** 1枚の図における現在位置 */
function LocatorMap({
  diagramId,
  slug,
  title,
}: {
  diagramId: string;
  slug: string;
  title: string;
}) {
  const diagram = getDiagram(diagramId);
  const meta = getDiagramMeta(diagramId);
  if (!diagram) return null;

  const { viewBox } = diagram;
  const active = diagram.nodes.filter((node) => node.slug === slug);
  const positions = active.map((node) => node.flowOrder).join(" / ");
  const diagramTitle = meta?.title ?? diagramId;

  return (
    <div className={styles.item}>
      <svg
        className={styles.map}
        viewBox={`${viewBox.minX} ${viewBox.minY} ${viewBox.width} ${viewBox.height}`}
        role="img"
        aria-label={`${diagramTitle}での位置: ${title}（処理順 ${positions} 番目）`}
      >
        <rect
          x={viewBox.minX}
          y={viewBox.minY}
          width={viewBox.width}
          height={viewBox.height}
          rx="24"
          fill="var(--c-surface-2)"
        />
        {diagram.backdrop.map((box) => (
          <rect
            key={`${box.x}-${box.y}`}
            x={box.x}
            y={box.y}
            width={box.width}
            height={box.height}
            rx={box.rx}
            fill="none"
            stroke="var(--c-border-strong)"
            strokeWidth="6"
            opacity={0.6}
          />
        ))}
        {diagram.nodes.map((node) => {
          const isActive = node.slug === slug;
          return (
            <rect
              key={node.nodeId}
              x={node.bbox.x}
              y={node.bbox.y}
              width={node.bbox.width}
              height={node.bbox.height}
              rx={node.bbox.rx}
              fill={isActive ? sectionFill(node.section) : "var(--c-border)"}
              opacity={isActive ? 1 : 0.5}
            />
          );
        })}
      </svg>
      <p className={styles.note}>
        <strong>{diagramTitle}</strong>
        <span>
          処理順 {positions} 番目 / 全 {diagram.nodes.length} ブロック
        </span>
        {meta ? <Link href={meta.page}>この図で確認する</Link> : null}
      </p>
    </div>
  );
}

/**
 * 詳細ページ上部に出す「図のどこにいるか」の小さな地図。
 * 図のノード座標（bbox）をそのまま縮小して描くので、図と位置感覚が一致する。
 *
 * 1つの記事が複数の図に登場することがある（例: KSampler は全体の地図と
 * 基本ワークフローの図の両方に出る）。その場合は図ごとに並べて表示する。
 */
export function MiniLocator({ slug, title }: { slug: string; title: string }) {
  const diagramIds = getDiagramIdsForSlug(slug).filter(
    (diagramId) => getDiagramMeta(diagramId)?.locator !== false,
  );

  if (diagramIds.length === 0) {
    return (
      <div className={styles.wrapper}>
        <p className={styles.note}>
          この記事は図の特定のブロックには対応していません。
          <Link href="/">全体の地図を見る</Link>
        </p>
      </div>
    );
  }

  return (
    <div className={styles.wrapper} data-count={diagramIds.length}>
      {diagramIds.map((diagramId) => (
        <LocatorMap
          key={diagramId}
          diagramId={diagramId}
          slug={slug}
          title={title}
        />
      ))}
      {diagramIds.length > 1 ? (
        <p className={styles.multiNote}>
          この処理は {diagramIds.length} つの図に登場します（
          {
            getNodesBySlug(slug).filter((node) =>
              diagramIds.includes(node.diagramId),
            ).length
          }{" "}
          ブロック）。
        </p>
      ) : null}
    </div>
  );
}
