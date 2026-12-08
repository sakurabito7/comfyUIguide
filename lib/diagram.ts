import diagramData from '@/generated/diagram-nodes.json';
import { SECTION_ORDER, type Section } from '@/lib/schema';

/**
 * 各図（public/assets/*-flow-ja.svg）から抽出したノード定義への型付きアクセス。
 * JSON は `npm run extract-nodes`（predev / prebuild で自動実行）が生成する。
 *
 * 図は階層構造を持つ。上位の図から下位の図へのリンク（kind: 'diagram'）と、
 * 図から記事へのリンク（kind: 'topic'）の2種類がある。
 */

export type DiagramNode = {
  /** このノードが属する図のID */
  diagramId: string;
  /** SVG の data-node-id。図の中で一意 */
  nodeId: string;
  /** リンク先の種類 */
  kind: 'topic' | 'diagram';
  /** kind が 'topic' のときの記事 slug。同じ slug を複数ノードが指すことがある */
  slug: string | null;
  /** kind が 'diagram' のときのリンク先の図ID */
  diagramRef: string | null;
  href: string;
  section: Section;
  /** 図を入口から出口へたどる順番（1始まり・欠番なし） */
  flowOrder: number;
  ariaLabel: string;
  title: string;
  subtitle: string;
  bbox: { x: number; y: number; width: number; height: number; rx: number };
};

export type Diagram = {
  id: string;
  source: string;
  viewBox: { minX: number; minY: number; width: number; height: number };
  nodes: DiagramNode[];
  /** リンクではない背景の箱（応用の図の、基本ワークフローのままのノード） */
  backdrop: { x: number; y: number; width: number; height: number; rx: number }[];
};

export type DiagramCollection = {
  diagrams: Record<string, Diagram>;
};

const collection = diagramData as DiagramCollection;

export const diagrams: Record<string, Diagram> = collection.diagrams;

export function getDiagramIds(): string[] {
  return Object.keys(diagrams).sort();
}

export function getDiagram(diagramId: string): Diagram | undefined {
  return diagrams[diagramId];
}

export function getDiagramOrThrow(diagramId: string): Diagram {
  const diagram = diagrams[diagramId];
  if (!diagram) {
    throw new Error(
      `図が見つかりません: "${diagramId}"（public/assets/${diagramId}-flow-ja.svg を作成してください）`,
    );
  }
  return diagram;
}

/** すべての図のノードを平らに並べる */
export function allNodes(): DiagramNode[] {
  return Object.values(diagrams).flatMap((diagram) => diagram.nodes);
}

export function getDiagramNodes(diagramId: string): DiagramNode[] {
  return getDiagramOrThrow(diagramId).nodes;
}

/** 図の中の特定のノード */
export function getNodeById(diagramId: string, nodeId: string): DiagramNode | undefined {
  return getDiagram(diagramId)?.nodes.find((n) => n.nodeId === nodeId);
}

/** どの図でもよいので、この nodeId を持つノードを探す（記事の diagramNode 検証に使う） */
export function findNodeById(nodeId: string): DiagramNode | undefined {
  return allNodes().find((n) => n.nodeId === nodeId);
}

/**
 * ある記事に対応するノード。
 * 同じ記事が1枚の図に複数回出ることも（Add & Norm）、
 * 複数の図に出ることも（右シフト＝Transformerの図と学習の図）ある。
 */
export function getNodesBySlug(slug: string, diagramId?: string): DiagramNode[] {
  const nodes = diagramId ? getDiagramNodes(diagramId) : allNodes();
  return nodes.filter((n) => n.slug === slug);
}

/** この記事が登場する図のID一覧 */
export function getDiagramIdsForSlug(slug: string): string[] {
  return [...new Set(getNodesBySlug(slug).map((n) => n.diagramId))];
}

/** いずれかの図が参照している記事 slug の一覧 */
export function allReferencedSlugs(): string[] {
  return [
    ...new Set(
      allNodes()
        .map((n) => n.slug)
        .filter((slug): slug is string => Boolean(slug)),
    ),
  ];
}

/** 図が参照している記事 slug（図ごと・フロー順） */
export function referencedSlugs(diagramId: string): string[] {
  return [
    ...new Set(
      getDiagramNodes(diagramId)
        .map((n) => n.slug)
        .filter((slug): slug is string => Boolean(slug)),
    ),
  ];
}

/** 区分ごとにノードをまとめる（狭い画面向けの一覧などで使う） */
export function groupNodesBySection(
  diagramId: string,
): { section: Section; nodes: DiagramNode[] }[] {
  const nodes = getDiagramNodes(diagramId);
  return SECTION_ORDER.map((section) => ({
    section,
    nodes: nodes.filter((n) => n.section === section),
  })).filter((group) => group.nodes.length > 0);
}
