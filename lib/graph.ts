/**
 * 前提知識・関連記事のグラフ操作。
 * 記事メタデータから独立させて、単体テストしやすくしている。
 */

export type Edges = ReadonlyMap<string, readonly string[]>;

/**
 * 有向グラフの閉路をすべて検出する。
 * 前提知識が循環していると学習順序を決められないため、ビルド時に失敗させる。
 *
 * @returns 閉路ごとのノード列（例: [["a","b","a"]]）。閉路がなければ空配列。
 */
export function detectCycles(edges: Edges): string[][] {
  const cycles: string[][] = [];
  const state = new Map<string, 'visiting' | 'done'>();
  const stack: string[] = [];
  const seen = new Set<string>();

  const visit = (node: string): void => {
    const current = state.get(node);
    if (current === 'done') return;
    if (current === 'visiting') {
      const start = stack.indexOf(node);
      const cycle = [...stack.slice(start), node];
      // 同じ閉路を回転違いで重複報告しないための正規化キー
      const key = [...cycle.slice(0, -1)].sort().join('>');
      if (!seen.has(key)) {
        seen.add(key);
        cycles.push(cycle);
      }
      return;
    }
    state.set(node, 'visiting');
    stack.push(node);
    for (const next of edges.get(node) ?? []) visit(next);
    stack.pop();
    state.set(node, 'done');
  };

  for (const node of edges.keys()) visit(node);
  return cycles;
}

/**
 * ある記事の前提知識を推移的に集め、依存の浅い順（先に読むべき順）に並べる。
 * 閉路があっても無限ループしないように訪問済みを管理する。
 */
export function collectPrerequisiteChain(start: string, edges: Edges): string[] {
  const ordered: string[] = [];
  const visited = new Set<string>([start]);

  const visit = (node: string): void => {
    for (const prerequisite of edges.get(node) ?? []) {
      if (visited.has(prerequisite)) continue;
      visited.add(prerequisite);
      visit(prerequisite);
      ordered.push(prerequisite);
    }
  };

  visit(start);
  return ordered;
}

/** 逆辺を作る（「この記事を前提にしている記事」の一覧に使う） */
export function invertEdges(edges: Edges): Map<string, string[]> {
  const inverted = new Map<string, string[]>();
  for (const [from, targets] of edges) {
    if (!inverted.has(from)) inverted.set(from, []);
    for (const to of targets) {
      const list = inverted.get(to) ?? [];
      list.push(from);
      inverted.set(to, list);
    }
  }
  return inverted;
}
